import { useCallback, useEffect, useRef, useState } from 'react';
import { Wind } from 'lucide-react';
import {
  BottleMaterial,
  BottlePose,
  FLOWER_SHEET_URL,
  FRAGRANCES,
  FragranceItem,
  IRIS_NOTES,
  LANDSCAPE_POSES,
  MORREALE_FINISHES,
  MorrealeVesselFinish,
  NEXT_LABELS,
  SECTION_COUNT,
  SECTION_NAMES,
  UPRIGHT_POSES,
} from './data/fragrances';
import { BottleEngine } from './lib/bottleShader';
import { CartDrawer, CartEntry } from './components/CartDrawer';
import { Ambient3DBackground } from './components/Ambient3DBackground';
import { SprayMistHandle, SprayMistOverlay } from './components/SprayMistOverlay';
import {
  SectionCollectionVault,
  SectionFredericMalle,
  SectionLattafaArmani,
  SectionMorreale,
  SectionShumukh,
} from './components/ExtraSections';

// Exact cubic-bezier evaluator
function makeCubicBezier(x1: number, y1: number, x2: number, y2: number) {
  const sampleX = (t: number) =>
    ((1 - 3 * x2 + 3 * x1) * t + (3 * x2 - 6 * x1)) * t * t + 3 * x1 * t;
  const sampleY = (t: number) =>
    ((1 - 3 * y2 + 3 * y1) * t + (3 * y2 - 6 * y1)) * t * t + 3 * y1 * t;
  const sampleDX = (t: number) =>
    3 * (1 - 3 * x2 + 3 * x1) * t * t + 2 * (3 * x2 - 6 * x1) * t + 3 * x1;

  return (x: number): number => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let t = x;
    for (let i = 0; i < 6; i++) {
      const err = sampleX(t) - x;
      const dx = sampleDX(t);
      if (Math.abs(err) < 1e-6 || Math.abs(dx) < 1e-6) break;
      t -= err / dx;
    }
    return sampleY(Math.max(0, Math.min(1, t)));
  };
}

const easeMain = makeCubicBezier(0.4, 0.04, 0.32, 1);
const easeCap = makeCubicBezier(0.3, 0.1, 0.4, 1);

function smoothstep(edge0: number, edge1: number, x: number) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

function lerp3(
  a: [number, number, number],
  b: [number, number, number],
  t: number
): [number, number, number] {
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
}

function computeU(w: number, h: number) {
  return w <= h ? Math.min(w / 390, h / 800) : Math.min(w / 1440, h / 900);
}

function getPose(index: number, isUpright: boolean): BottlePose {
  const table = isUpright ? UPRIGHT_POSES : LANDSCAPE_POSES;
  return table[Math.max(0, Math.min(SECTION_COUNT - 1, index))];
}

function normalizeAngle(rad: number) {
  const twoPi = Math.PI * 2;
  return ((((rad + Math.PI) % twoPi) + twoPi) % twoPi) - Math.PI;
}

// Color interpolation for foreground ink (#5e0b26) -> cream (#f6ead9)
function fgColorString(night: number) {
  const r = Math.round(lerp(94, 246, night));
  const g = Math.round(lerp(11, 234, night));
  const b = Math.round(lerp(38, 217, night));
  return `rgb(${r}, ${g}, ${b})`;
}

export default function App() {
  const [viewport, setViewport] = useState({
    w: typeof window !== 'undefined' ? window.innerWidth : 1440,
    h: typeof window !== 'undefined' ? window.innerHeight : 900,
  });
  const isUpright = viewport.w <= viewport.h;
  const reducedMotionRef = useRef(
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );
  const [reducedMotion, setReducedMotion] = useState(reducedMotionRef.current);

  // Active React states for UI copy & controls
  const [displaySection, setDisplaySection] = useState(0);
  const [navSection, setNavSection] = useState(0); // switches at 0.65s
  const [openNoteId, setOpenNoteId] = useState<string | null>('iris-root');
  const [irisAdded, setIrisAdded] = useState(false);

  // Extra sections state
  const [selectedArchiveHouse, setSelectedArchiveHouse] = useState<
    'lattafa-khamrah' | 'armani-prive'
  >('lattafa-khamrah');
  const [selectedFinish, setSelectedFinish] = useState<MorrealeVesselFinish>(
    MORREALE_FINISHES[0]
  );
  const [activeVaultId, setActiveVaultId] = useState<string>('creed-aventus');

  // Cart state
  const [cart, setCart] = useState<CartEntry[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const totalCartCount = cart.reduce((sum, e) => sum + e.qty, 0);

  // Night mode UI state — site defaults permanently to lush velvet plum night
  const [isNightUI, setIsNightUI] = useState(true);
  const autoNightTimerRef = useRef<number | null>(null);
  const autoNightCancelledRef = useRef(false);

  // Drag cursor indicator
  const [cursorMode, setCursorMode] = useState<'default' | 'grab' | 'grabbing'>('default');

  // WebGL2 canvas ref, engine & mist spray ref
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<BottleEngine | null>(null);
  const sprayRef = useRef<SprayMistHandle | null>(null);
  const rafRef = useRef<number | null>(null);

  // Animation clock & physics refs (zero React re-renders during 60fps shader loop!)
  const animRef = useRef({
    loaded: false,
    entranceStart: 0,
    entranceDone: false,

    currentSection: 0,
    fromSection: 0,
    toSection: 0,
    direction: 1,
    transitionStart: 0,
    inTransition: false,
    navSwitched: true,

    // Manual yaw offset & inertia
    manualYaw: 0,
    spinStartManualYaw: 0,
    spinDelta: 0,
    dragActive: false,
    dragLastX: 0,
    dragVelocity: 0, // rad / ms
    dragLastT: 0,
    inertiaActive: false,

    // "Turn it yourself" 2.2s smooth 360 spin
    selfTurnActive: false,
    selfTurnStart: 0,
    selfTurnBaseYaw: 0,

    // Night transition (defaults to 1 = velvet plum night across entire site)
    night: 1,
    nightFrom: 1,
    nightTo: 1,
    nightAnimStart: 0,
    nightAnimDur: 310,
    nightAnimating: false,
    leavingNightWithSection: false,

    // Morphing material state
    matFrom: { ...FRAGRANCES['isolvie-iris'].material } as BottleMaterial,
    matTo: { ...FRAGRANCES['isolvie-iris'].material } as BottleMaterial,
    matStart: 0,
    matDur: 680,
    matAnimating: false,

    // Cap pop-off & perfume spray mist animation
    sprayPhase: 'idle' as 'idle' | 'opening' | 'open' | 'closing',
    sprayStart: 0,
    sprayCloseAt: 0,
    sprayBurstFired: false,
    sprayProgress: 0, // 0 closed .. 1 lifted open
    sprayRecoil: 0, // gentle tactile bounce on bottle
    sprayMistRgb: FRAGRANCES['isolvie-iris'].mistRgb as [number, number, number],
    pointerDownX: 0,
    pointerDownY: 0,
    pointerMoved: false,

    // DOM section refs for zero-overhead compositor fades
    needsRender: true,
    bottleOpacity: 0,
  });

  // Live wheel state machine refs (Section 13)
  const wheelRef = useRef({
    lastEventTime: 0,
    lastMoveTime: -99999,
    recentDeltas: [] as number[],
  });

  // Touch swipe tracking
  const touchRef = useRef({
    active: false,
    startY: 0,
    swiped: false,
  });

  // DOM element refs for direct 60fps style updates without React churn
  const sectionRefs = useRef<(HTMLElement | null)[]>([]);
  const nightBgRef = useRef<HTMLDivElement | null>(null);
  const discGlowRef = useRef<HTMLDivElement | null>(null);
  const navRef = useRef<HTMLElement | null>(null);
  const bottomLeftRef = useRef<HTMLButtonElement | null>(null);
  const bottomRightRef = useRef<HTMLButtonElement | null>(null);
  const railRef = useRef<HTMLDivElement | null>(null);
  const kickLoopRef = useRef<() => void>(() => {});

  // Sync latest React selections into refs for animation loop
  const archiveHouseRef = useRef(selectedArchiveHouse);
  const finishRef = useRef(selectedFinish);
  const activeVaultRef = useRef(activeVaultId);
  useEffect(() => {
    archiveHouseRef.current = selectedArchiveHouse;
  }, [selectedArchiveHouse]);
  useEffect(() => {
    finishRef.current = selectedFinish;
  }, [selectedFinish]);
  useEffect(() => {
    activeVaultRef.current = activeVaultId;
  }, [activeVaultId]);

  const getActiveFragrance = useCallback((secIdx: number): FragranceItem => {
    if (secIdx <= 3) return FRAGRANCES['isolvie-iris'];
    if (secIdx === 4) return FRAGRANCES[archiveHouseRef.current];
    if (secIdx === 5) return FRAGRANCES['shumukh'];
    if (secIdx === 6) return FRAGRANCES['frederic-malle'];
    if (secIdx === 7) return FRAGRANCES['morreale-paris'];
    return FRAGRANCES[activeVaultRef.current] ?? FRAGRANCES['creed-aventus'];
  }, []);

  // Resolve target BottleMaterial for any section index
  const resolveMaterialForSection = useCallback((secIdx: number): BottleMaterial => {
    if (secIdx <= 3) return FRAGRANCES['isolvie-iris'].material;
    if (secIdx === 4) return FRAGRANCES[archiveHouseRef.current].material;
    if (secIdx === 5) return FRAGRANCES['shumukh'].material;
    if (secIdx === 6) return FRAGRANCES['frederic-malle'].material;
    if (secIdx === 7) {
      const f = finishRef.current;
      return {
        ...FRAGRANCES['morreale-paris'].material,
        capColor: f.capColor,
        goldColor: f.goldColor,
        liquidAbsorb: f.liquidAbsorb,
      };
    }
    return (FRAGRANCES[activeVaultRef.current] ?? FRAGRANCES['creed-aventus']).material;
  }, []);

  // Trigger smooth material transition (e.g., when switching Lattafa <-> Armani or Morreale finish)
  const morphMaterialTo = useCallback((target: BottleMaterial, dur = 520) => {
    const a = animRef.current;
    const now = performance.now();
    a.matFrom = getInterpolatedMaterial(a, now);
    a.matTo = { ...target };
    a.matStart = now;
    a.matDur = dur;
    a.matAnimating = true;
    a.needsRender = true;
    engineRef.current?.resetAccumulation();
    kickLoopRef.current();
  }, []);

  // Interpolate current material values cleanly
  function getInterpolatedMaterial(a: typeof animRef.current, now: number) {
    if (!a.matAnimating) return a.matTo;
    const t = Math.max(0, Math.min(1, (now - a.matStart) / a.matDur));
    const e = smoothstep(0, 1, t);
    const activeLabel = t < 0.5 ? a.matFrom : a.matTo;
    return {
      labelTitle: activeLabel.labelTitle,
      labelSubtitle: activeLabel.labelSubtitle,
      liquidAbsorb: lerp3(a.matFrom.liquidAbsorb, a.matTo.liquidAbsorb, e),
      capColor: lerp3(a.matFrom.capColor, a.matTo.capColor, e),
      goldColor: lerp3(a.matFrom.goldColor, a.matTo.goldColor, e),
      labelColor: lerp3(a.matFrom.labelColor, a.matTo.labelColor, e),
      liquidTop: lerp(a.matFrom.liquidTop, a.matTo.liquidTop, e),
    };
  }

  // Trigger night fade
  const setNightTarget = useCallback((targetNight: number, dur = 310) => {
    const a = animRef.current;
    a.nightFrom = a.night;
    a.nightTo = targetNight;
    a.nightAnimStart = performance.now();
    a.nightAnimDur = dur;
    a.nightAnimating = true;
    a.leavingNightWithSection = false;
    setIsNightUI(targetNight > 0.5);
    a.needsRender = true;
    engineRef.current?.resetAccumulation();
    kickLoopRef.current();
  }, []);

  const clearAutoNight = useCallback(() => {
    if (autoNightTimerRef.current !== null) {
      window.clearTimeout(autoNightTimerRef.current);
      autoNightTimerRef.current = null;
    }
  }, []);

  // Apply foreground & night styles directly to DOM for zero-jank frame sync
  const applyNightDOM = useCallback((n: number) => {
    const fg = fgColorString(n);
    const lineCol =
      n > 0.5
        ? `rgba(246, 234, 217, ${lerp(0.27, 0.34, n).toFixed(3)})`
        : `rgba(94, 11, 38, 0.27)`;
    const hoverBg = `rgba(${Math.round(lerp(94, 246, n))}, ${Math.round(
      lerp(11, 234, n)
    )}, ${Math.round(lerp(38, 217, n))}, ${lerp(0.09, 0.16, n).toFixed(3)})`;

    const r = Math.round(lerp(94, 246, n));
    const g = Math.round(lerp(11, 234, n));
    const b = Math.round(lerp(38, 217, n));
    const fgMuted = `rgba(${r}, ${g}, ${b}, 0.72)`;
    const pillBg = n > 0.5 ? '#f6ead9' : '#5e0b26';
    const pillFg = n > 0.5 ? '#5e0b26' : '#f6ead9';
    const pillHover = n > 0.5 ? '#fff4e4' : '#7d1235';

    document.documentElement.style.setProperty('--night', n.toFixed(4));
    document.documentElement.style.setProperty('--fg', fg);
    document.documentElement.style.setProperty('--fg-muted', fgMuted);
    document.documentElement.style.setProperty('--fg-line', lineCol);
    document.documentElement.style.setProperty('--circle-hover', hoverBg);
    document.documentElement.style.setProperty('--pill-bg', pillBg);
    document.documentElement.style.setProperty('--pill-fg', pillFg);
    document.documentElement.style.setProperty('--pill-hover', pillHover);

    if (nightBgRef.current) {
      nightBgRef.current.style.opacity = n.toFixed(4);
    }
    if (discGlowRef.current) {
      discGlowRef.current.style.opacity = n.toFixed(4);
    }
    if (navRef.current) navRef.current.style.color = fg;
    if (bottomLeftRef.current) bottomLeftRef.current.style.color = fg;
    if (bottomRightRef.current) bottomRightRef.current.style.color = fg;
    if (railRef.current) railRef.current.style.color = fg;
  }, []);

  // Main animation frame tick
  const tick = useCallback(
    (now: number) => {
      const a = animRef.current;
      const w = window.innerWidth;
      const h = window.innerHeight;
      const u = computeU(w, h);
      const upright = w <= h;
      const rm = reducedMotionRef.current;

      let moving = false;

      // 1. Entrance fade & 0.7 rad turn
      let entranceScale = 1;
      let entranceYaw = 0;
      if (a.loaded && !a.entranceDone) {
        const dt = (now - a.entranceStart) / 1000;
        if (rm) {
          a.bottleOpacity = 1;
          a.entranceDone = true;
        } else {
          a.bottleOpacity = Math.min(1, dt / 0.35);
          const p = Math.min(1, dt / 1.5);
          const ep = easeMain(p);
          entranceYaw = lerp(-0.7, 0, ep);
          entranceScale = lerp(0.94, 1.0, ep);
          if (dt < 1.5) {
            moving = true;
          } else {
            a.entranceDone = true;
            a.bottleOpacity = 1;
          }
        }
      }

      // 2. Section move clock (1.5s exact)
      let pose: BottlePose = getPose(a.currentSection, upright);
      let spinYaw = 0;

      if (a.inTransition) {
        const dt = (now - a.transitionStart) / 1000;
        const p = Math.max(0, Math.min(1, dt / 1.5));
        const ep = easeMain(p);

        const fromP = getPose(a.fromSection, upright);
        const toP = getPose(a.toSection, upright);

        // Cap choreography per spec
        let capLift = lerp(fromP.capLift, toP.capLift, ep);
        let capTilt = lerp(fromP.capTilt, toP.capTilt, ep);
        let capPitch = lerp(fromP.capPitch, toP.capPitch, ep);
        let capShift = lerp(fromP.capShift, toP.capShift, ep);

        if (a.toSection === 2 && a.fromSection !== 2) {
          // Going to Section 3: open from 14% to 94%
          const cp = Math.max(0, Math.min(1, (p - 0.14) / (0.94 - 0.14)));
          const ecp = easeCap(cp);
          capLift = toP.capLift * ecp;
          // Tips once 30% open
          const tipP = Math.max(0, Math.min(1, (ecp - 0.3) / 0.7));
          capTilt = toP.capTilt * tipP;
          capPitch = toP.capPitch * tipP;
          capShift = toP.capShift * tipP;
        } else if (a.fromSection === 2 && a.toSection !== 2) {
          // Leaving Section 3: close from 3% to 63%
          const cp = Math.max(0, Math.min(1, (p - 0.03) / (0.63 - 0.03)));
          const ecp = 1 - easeCap(cp);
          capLift = fromP.capLift * ecp;
          capTilt = fromP.capTilt * ecp;
          capPitch = fromP.capPitch * ecp;
          capShift = fromP.capShift * ecp;
        }

        pose = {
          x: lerp(fromP.x, toP.x, ep),
          y: lerp(fromP.y, toP.y, ep),
          s: lerp(fromP.s, toP.s, ep),
          roll: lerp(fromP.roll, toP.roll, ep),
          yaw: lerp(fromP.yaw, toP.yaw, ep),
          capLift,
          capTilt,
          capPitch,
          capShift,
        };

        spinYaw = lerp(a.spinStartManualYaw, a.spinStartManualYaw + a.spinDelta, ep);

        // Old section content: 0 to 0.42s fade out + 4.5% drift
        const oldEl = sectionRefs.current[a.fromSection];
        if (oldEl) {
          const op = smoothstep(0, 0.42, dt);
          const drift = -a.direction * op * h * 0.045;
          oldEl.style.opacity = (1 - op).toFixed(4);
          oldEl.style.transform = `translate3d(0, ${drift.toFixed(2)}px, 0)`;
          oldEl.style.pointerEvents = 'none';
          oldEl.style.visibility = op >= 0.999 ? 'hidden' : 'visible';
        }

        // Nav underline & next label change at 0.65s
        if (!a.navSwitched && dt >= 0.65) {
          a.navSwitched = true;
          setNavSection(a.toSection);
        }

        // New section content: 0.85s to 1.40s fade in (quadratic ease-out) + 2.2% travel
        const newEl = sectionRefs.current[a.toSection];
        if (newEl) {
          const npRaw = Math.max(0, Math.min(1, (dt - 0.85) / (1.4 - 0.85)));
          const np = 1 - (1 - npRaw) * (1 - npRaw);
          const drift = a.direction * (1 - np) * h * 0.022;
          newEl.style.opacity = np.toFixed(4);
          newEl.style.transform = `translate3d(0, ${drift.toFixed(2)}px, 0)`;
          newEl.style.visibility = npRaw > 0 ? 'visible' : 'hidden';
          newEl.style.pointerEvents = npRaw >= 0.98 ? 'auto' : 'none';
        }

        // Leaving section 4 in daytime: fade smoothly back to velvet plum night (0.45s to 0.85s)
        if (a.leavingNightWithSection) {
          const lp = smoothstep(0.45, 0.85, dt);
          a.night = lerp(a.nightFrom, 1, lp);
          applyNightDOM(a.night);
        }

        if (dt < 1.5) {
          moving = true;
        } else {
          a.inTransition = false;
          a.currentSection = a.toSection;
          a.manualYaw = 0;
          a.spinStartManualYaw = 0;
          a.spinDelta = 0;
          if (!a.navSwitched) {
            a.navSwitched = true;
            setNavSection(a.toSection);
          }
          if (a.leavingNightWithSection) {
            a.leavingNightWithSection = false;
            a.night = 1;
            applyNightDOM(1);
            setIsNightUI(true);
          }
          setDisplaySection(a.toSection);
          if (oldEl) {
            oldEl.style.opacity = '0';
            oldEl.style.visibility = 'hidden';
            oldEl.style.pointerEvents = 'none';
          }
          if (newEl) {
            newEl.style.opacity = '1';
            newEl.style.transform = 'translate3d(0, 0, 0)';
            newEl.style.visibility = 'visible';
            newEl.style.pointerEvents = 'auto';
          }
        }
      } else {
        spinYaw = a.manualYaw;
      }

      // 3. "Turn it yourself" smooth 2.2s full turn
      if (a.selfTurnActive) {
        const dt = (now - a.selfTurnStart) / 1000;
        const p = Math.min(1, dt / 2.2);
        const ep = easeMain(p);
        a.manualYaw = a.selfTurnBaseYaw + ep * Math.PI * 2;
        spinYaw = a.manualYaw;
        moving = true;
        if (p >= 1) {
          a.selfTurnActive = false;
          a.manualYaw = normalizeAngle(a.manualYaw);
        }
      }

      // 4. Drag release inertia (~260ms decay)
      if (a.inertiaActive && !a.dragActive) {
        const dtMs = Math.min(48, Math.max(1, now - a.dragLastT));
        a.dragLastT = now;
        a.manualYaw += a.dragVelocity * dtMs;
        a.dragVelocity *= Math.exp(-dtMs / 105);
        spinYaw = a.manualYaw;
        moving = true;
        if (Math.abs(a.dragVelocity) < 0.00004) {
          a.inertiaActive = false;
          a.dragVelocity = 0;
        }
      }

      // 5. Night transition animation (switch or 0.9s auto-night)
      if (a.nightAnimating && !a.leavingNightWithSection) {
        const t = Math.min(1, (now - a.nightAnimStart) / a.nightAnimDur);
        const e = smoothstep(0, 1, t);
        a.night = lerp(a.nightFrom, a.nightTo, e);
        applyNightDOM(a.night);
        moving = true;
        if (t >= 1) {
          a.nightAnimating = false;
          a.night = a.nightTo;
        }
      }

      // 6. Material morphing between houses / Morreale finishes
      const curMat = getInterpolatedMaterial(a, now);
      let labelOpacity = 1;
      if (a.matAnimating) {
        const t = Math.min(1, (now - a.matStart) / a.matDur);
        // Subtle fade dip right around mid-spin swap
        labelOpacity = t < 0.5 ? 1 - t * 1.8 : (t - 0.5) * 1.8;
        labelOpacity = Math.max(0.05, Math.min(1, labelOpacity));
        moving = true;
        if (t >= 1) {
          a.matAnimating = false;
          labelOpacity = 1;
        }
      }

      // 7. Cap pop-off & perfume spray mist burst animation
      if (a.sprayPhase !== 'idle') {
        moving = true;
        const fireMist = () => {
          const dirX = pose.x > 120 ? -1 : 1;
          const nozzleX = w * 0.5 + pose.x * u + pose.s * u * 0.24 * dirX;
          const nozzleY = h * 0.5 + pose.y * u - pose.s * u * 1.08;
          sprayRef.current?.burst(nozzleX, nozzleY, dirX, a.sprayMistRgb);
          a.sprayRecoil = 1;
        };

        if (a.sprayPhase === 'opening') {
          const dt = (now - a.sprayStart) / 195;
          if (dt >= 1) {
            a.sprayProgress = 1;
            a.sprayPhase = 'open';
            if (!a.sprayBurstFired) {
              a.sprayBurstFired = true;
              fireMist();
            }
          } else {
            a.sprayProgress = easeCap(Math.max(0, dt));
          }
        } else if (a.sprayPhase === 'open') {
          a.sprayProgress = 1;
          if (now >= a.sprayCloseAt) {
            a.sprayPhase = 'closing';
            a.sprayStart = now;
          }
        } else if (a.sprayPhase === 'closing') {
          const dt = (now - a.sprayStart) / 340;
          if (dt >= 1) {
            a.sprayProgress = 0;
            a.sprayPhase = 'idle';
          } else {
            a.sprayProgress = 1 - easeCap(Math.max(0, dt));
          }
        }
      }

      if (a.sprayRecoil > 0.005) {
        a.sprayRecoil *= 0.8;
        moving = true;
      } else {
        a.sprayRecoil = 0;
      }

      const sp = a.sprayProgress;
      const effCapLift = Math.max(pose.capLift, sp * 0.88);
      const effCapTilt = pose.capLift > 0.1 ? pose.capTilt : lerp(pose.capTilt, -0.26, Math.max(0, (sp - 0.25) / 0.75));
      const effCapPitch = pose.capLift > 0.1 ? pose.capPitch : lerp(pose.capPitch, 0.30, Math.max(0, (sp - 0.25) / 0.75));
      const effCapShift = pose.capLift > 0.1 ? pose.capShift : lerp(pose.capShift, -0.06, Math.max(0, (sp - 0.25) / 0.75));

      // Background tint passed to glass rear refraction
      const dayStage: [number, number, number] = [0.91, 0.84, 0.81];
      const nightStage: [number, number, number] = [0.16, 0.035, 0.095];
      const stageBgColor = lerp3(dayStage, nightStage, a.night);

      const engine = engineRef.current;
      let moreSamples = false;
      if (engine && engine.supported && engine.ready && a.loaded) {
        moreSamples = engine.render(
          {
            cx: pose.x * u,
            cy: (pose.y + a.sprayRecoil * 7.0) * u,
            scale: pose.s * u * entranceScale,
            yaw: pose.yaw + spinYaw + entranceYaw,
            roll: pose.roll,
            pitch: 0,
            capLift: effCapLift,
            capTilt: effCapTilt,
            capPitch: effCapPitch,
            capShift: effCapShift,
            night: a.night,
            opacity: a.bottleOpacity,
            liquidAbsorb: curMat.liquidAbsorb,
            capColor: curMat.capColor,
            goldColor: curMat.goldColor,
            labelColor: curMat.labelColor,
            stageBgColor,
            labelOpacity,
            labelTitle: curMat.labelTitle,
            labelSubtitle: curMat.labelSubtitle,
          },
          moving || a.dragActive || a.needsRender
        );
        a.needsRender = false;
      }

      if (moving || a.dragActive || moreSamples || (a.loaded && !a.entranceDone)) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        rafRef.current = null;
      }
    },
    [applyNightDOM]
  );

  const kickLoop = useCallback(() => {
    if (rafRef.current === null) {
      rafRef.current = requestAnimationFrame(tick);
    }
  }, [tick]);

  useEffect(() => {
    kickLoopRef.current = kickLoop;
  }, [kickLoop]);

  // Navigate to target section index
  const goToSection = useCallback(
    (targetIdx: number) => {
      const clamped = Math.max(0, Math.min(SECTION_COUNT - 1, targetIdx));
      const a = animRef.current;
      if (a.inTransition) return;
      if (clamped === a.currentSection) return;

      clearAutoNight();
      a.selfTurnActive = false;
      a.inertiaActive = false;
      a.dragActive = false;

      const dir = clamped > a.currentSection ? 1 : -1;
      const now = performance.now();
      wheelRef.current.lastMoveTime = now;

      // Leaving Section 4 (index 3) in daytime -> restore velvet plum night smoothly
      const leavingDay = a.currentSection === 3 && a.night < 0.98;

      // Instant jump for reduced motion
      if (reducedMotionRef.current) {
        const oldEl = sectionRefs.current[a.currentSection];
        const newEl = sectionRefs.current[clamped];
        if (oldEl) {
          oldEl.style.opacity = '0';
          oldEl.style.visibility = 'hidden';
          oldEl.style.pointerEvents = 'none';
        }
        if (newEl) {
          newEl.style.opacity = '1';
          newEl.style.transform = 'translate3d(0,0,0)';
          newEl.style.visibility = 'visible';
          newEl.style.pointerEvents = 'auto';
        }
        a.currentSection = clamped;
        a.manualYaw = 0;
        if (leavingDay) {
          a.night = 1;
          applyNightDOM(1);
          setIsNightUI(true);
        }
        a.matTo = resolveMaterialForSection(clamped);
        a.matAnimating = false;
        setDisplaySection(clamped);
        setNavSection(clamped);
        a.needsRender = true;
        engineRef.current?.resetAccumulation();
        kickLoop();
        return;
      }

      // Compute single 360° turn; if user left it turned by hand, turn the rest of the way to front
      const residual = normalizeAngle(a.manualYaw);
      let spinDelta = dir * Math.PI * 2;
      if (Math.abs(residual) > 0.08) {
        if (dir > 0) {
          spinDelta = ((Math.PI * 2 - (residual % (Math.PI * 2))) % (Math.PI * 2));
          if (spinDelta < 0.35) spinDelta += Math.PI * 2;
        } else {
          spinDelta = -(((residual % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2));
          if (Math.abs(spinDelta) < 0.35) spinDelta -= Math.PI * 2;
        }
      }

      a.fromSection = a.currentSection;
      a.toSection = clamped;
      a.direction = dir;
      a.transitionStart = now;
      a.inTransition = true;
      a.navSwitched = false;
      a.spinStartManualYaw = a.manualYaw;
      a.spinDelta = spinDelta;

      if (leavingDay) {
        a.nightFrom = a.night;
        a.nightTo = 1;
        a.nightAnimating = false;
        a.leavingNightWithSection = true;
      } else {
        a.leavingNightWithSection = false;
      }

      // Prepare morphing bottle material for destination fragrance
      const destMat = resolveMaterialForSection(clamped);
      const curMat = getInterpolatedMaterial(a, now);
      if (
        curMat.labelTitle !== destMat.labelTitle ||
        curMat.labelSubtitle !== destMat.labelSubtitle ||
        curMat.liquidAbsorb[0] !== destMat.liquidAbsorb[0]
      ) {
        a.matFrom = { ...curMat };
        a.matTo = { ...destMat };
        a.matStart = now + 220;
        a.matDur = 780;
        a.matAnimating = true;
      }

      a.needsRender = true;
      engineRef.current?.resetAccumulation();
      kickLoop();
    },
    [applyNightDOM, clearAutoNight, kickLoop, resolveMaterialForSection]
  );

  // Bottom-left Next button (loops Section 8 -> Section 1)
  const handleNextSection = useCallback(() => {
    const a = animRef.current;
    const cur = a.inTransition ? a.toSection : a.currentSection;
    const next = cur >= SECTION_COUNT - 1 ? 0 : cur + 1;
    goToSection(next);
  }, [goToSection]);

  // "Turn it yourself" smooth 2.2s full turn
  const handleTurnYourself = useCallback(() => {
    if (reducedMotionRef.current) return;
    const a = animRef.current;
    if (a.inTransition) return;
    a.inertiaActive = false;
    a.selfTurnActive = true;
    a.selfTurnStart = performance.now();
    a.selfTurnBaseYaw = a.manualYaw;
    kickLoop();
  }, [kickLoop]);

  // Add fragrance to bag
  const handleAddToCart = useCallback((item: FragranceItem, variant?: string) => {
    setCart((prev) => {
      const idx = prev.findIndex(
        (e) => e.item.id === item.id && (e.variant ?? '') === (variant ?? '')
      );
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], qty: next[idx].qty + 1 };
        return next;
      }
      return [...prev, { item, qty: 1, variant }];
    });
  }, []);

  const handleUpdateQty = useCallback(
    (id: string, variant: string | undefined, delta: number) => {
      setCart((prev) =>
        prev
          .map((e) =>
            e.item.id === id && (e.variant ?? '') === (variant ?? '')
              ? { ...e, qty: e.qty + delta }
              : e
          )
          .filter((e) => e.qty > 0)
      );
    },
    []
  );

  const handleRemoveCart = useCallback((id: string, variant: string | undefined) => {
    setCart((prev) =>
      prev.filter(
        (e) => !(e.item.id === id && (e.variant ?? '') === (variant ?? ''))
      )
    );
  }, []);

  // Trigger cap pop-off & volumetric perfume mist spray!
  const triggerSpray = useCallback(
    (overrideItem?: FragranceItem) => {
      const a = animRef.current;
      const now = performance.now();
      const frag = overrideItem ?? getActiveFragrance(a.currentSection);
      a.sprayMistRgb = frag.mistRgb;

      const fireImmediate = () => {
        const w = window.innerWidth;
        const h = window.innerHeight;
        const u = computeU(w, h);
        const pose = getPose(a.currentSection, w <= h);
        const dirX = pose.x > 120 ? -1 : 1;
        const nozzleX = w * 0.5 + pose.x * u + pose.s * u * 0.24 * dirX;
        const nozzleY = h * 0.5 + pose.y * u - pose.s * u * 1.08;
        sprayRef.current?.burst(nozzleX, nozzleY, dirX, frag.mistRgb);
        a.sprayRecoil = 1;
      };

      // If cap is already lifted (or on Section 3 where it floats open), fire mist immediately!
      if (a.sprayPhase === 'open' || a.currentSection === 2) {
        a.sprayPhase = 'open';
        a.sprayProgress = 1;
        a.sprayBurstFired = true;
        a.sprayCloseAt = now + 1750;
        fireImmediate();
      } else {
        a.sprayPhase = 'opening';
        a.sprayStart = now;
        a.sprayBurstFired = false;
        a.sprayCloseAt = now + 1900;
      }
      a.needsRender = true;
      engineRef.current?.resetAccumulation();
      kickLoop();
    },
    [getActiveFragrance, kickLoop]
  );

  // Vault card click: preview live on the WebGL2 bottle and optionally pop cap + spray
  const handleSelectVaultPerfume = useCallback(
    (item: FragranceItem, shouldSpray: boolean) => {
      setActiveVaultId(item.id);
      activeVaultRef.current = item.id;
      morphMaterialTo(item.material, 480);
      if (shouldSpray) {
        window.setTimeout(() => {
          triggerSpray(item);
        }, 120);
      }
    },
    [morphMaterialTo, triggerSpray]
  );

  // Section 5 house switcher -> morph live WebGL2 bottle!
  const handleSelectArchiveHouse = useCallback(
    (id: 'lattafa-khamrah' | 'armani-prive') => {
      setSelectedArchiveHouse(id);
      archiveHouseRef.current = id;
      morphMaterialTo(FRAGRANCES[id].material, 540);
    },
    [morphMaterialTo]
  );

  // Section 8 vessel finish switcher -> morph live WebGL2 bottle!
  const handleSelectMorrealeFinish = useCallback(
    (finish: MorrealeVesselFinish) => {
      setSelectedFinish(finish);
      finishRef.current = finish;
      morphMaterialTo(
        {
          ...FRAGRANCES['morreale-paris'].material,
          capColor: finish.capColor,
          goldColor: finish.goldColor,
          liquidAbsorb: finish.liquidAbsorb,
        },
        520
      );
    },
    [morphMaterialTo]
  );

  // Bottle hit test for drag cursor & turning
  const isPointOnBottle = useCallback((clientX: number, clientY: number) => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const u = computeU(w, h);
    const upright = w <= h;
    const a = animRef.current;
    const pose = getPose(a.inTransition ? a.toSection : a.currentSection, upright);
    const cx = w * 0.5 + pose.x * u;
    const cy = h * 0.5 + pose.y * u;
    const halfW = pose.s * u * 1.15;
    const topY = cy - pose.s * u * (1.55 + pose.capLift * 0.7);
    const botY = cy + pose.s * u * 1.45;
    return (
      clientX >= cx - halfW &&
      clientX <= cx + halfW &&
      clientY >= topY &&
      clientY <= botY
    );
  }, []);

  // Initialize WebGL2 engine, fonts, and flower sheet load gate (max 2.5s)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let shaderReady = false;
    let fontsReady = false;
    let sheetReady = false;
    let started = false;

    const tryStart = () => {
      if (started) return;
      if (shaderReady && fontsReady && sheetReady) {
        started = true;
        const a = animRef.current;
        a.loaded = true;
        a.entranceStart = performance.now();
        a.needsRender = true;
        // Initialize section 0 visible cleanly
        sectionRefs.current.forEach((el, idx) => {
          if (!el) return;
          if (idx === 0) {
            el.style.opacity = '1';
            el.style.visibility = 'visible';
            el.style.pointerEvents = 'auto';
            el.style.transform = 'translate3d(0,0,0)';
          } else {
            el.style.opacity = '0';
            el.style.visibility = 'hidden';
            el.style.pointerEvents = 'none';
          }
        });
        applyNightDOM(1);
        kickLoop();
      }
    };

    const engine = new BottleEngine(canvas, () => {
      shaderReady = true;
      tryStart();
    });
    engineRef.current = engine;

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        fontsReady = true;
        engineRef.current?.refreshLabelTexture('Isolvie', 'Iris');
        animRef.current.needsRender = true;
        tryStart();
      });
    } else {
      fontsReady = true;
    }

    const img = new Image();
    img.src = FLOWER_SHEET_URL;
    const sheetTimeout = window.setTimeout(() => {
      sheetReady = true;
      tryStart();
    }, 2500);
    img.onload = () => {
      window.clearTimeout(sheetTimeout);
      sheetReady = true;
      tryStart();
    };
    img.onerror = () => {
      window.clearTimeout(sheetTimeout);
      sheetReady = true;
      tryStart();
    };

    const safetyTimeout = window.setTimeout(() => {
      shaderReady = true;
      fontsReady = true;
      sheetReady = true;
      tryStart();
    }, 2600);

    return () => {
      window.clearTimeout(sheetTimeout);
      window.clearTimeout(safetyTimeout);
      clearAutoNight();
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      engine.dispose();
      engineRef.current = null;
    };
  }, [applyNightDOM, clearAutoNight, kickLoop]);

  // Listen to resize & reduced motion changes
  useEffect(() => {
    const onResize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      setViewport({ w, h });
      engineRef.current?.resize(w, h);
      animRef.current.needsRender = true;
      kickLoop();
    };
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onMq = (e: MediaQueryListEvent) => {
      reducedMotionRef.current = e.matches;
      setReducedMotion(e.matches);
    };
    window.addEventListener('resize', onResize);
    mq.addEventListener('change', onMq);
    return () => {
      window.removeEventListener('resize', onResize);
      mq.removeEventListener('change', onMq);
    };
  }, [kickLoop]);

  // Exact Wheel, Keyboard, Touch Swipe, and Bottle Drag Listeners (Section 13)
  useEffect(() => {
    const onWheel = (e: WheelEvent) => {
      if (cartOpen) return;
      e.preventDefault();

      let delta = e.deltaY;
      if (e.deltaMode === 1) delta *= 16;
      else if (e.deltaMode === 2) delta *= window.innerHeight;
      const absD = Math.abs(delta);
      if (absD < 2) return;

      const now = performance.now();
      const ws = wheelRef.current;
      const timeSinceLastEvt = now - ws.lastEventTime;
      const timeSinceMove = now - ws.lastMoveTime;

      const avg =
        ws.recentDeltas.length > 0
          ? ws.recentDeltas.reduce((s, v) => s + v, 0) / ws.recentDeltas.length
          : 0;
      ws.recentDeltas.push(absD);
      if (ws.recentDeltas.length > 6) ws.recentDeltas.shift();
      ws.lastEventTime = now;

      // Ignore all wheel input for 1.65s after move starts (nothing queued)
      if (timeSinceMove < 1650) return;

      const pauseThreshold = timeSinceMove < 3200 ? 480 : 180;
      const isNewGestureByPause = timeSinceLastEvt > pauseThreshold;
      const isClearPush =
        timeSinceMove >= 2200 && absD > 30 && avg > 0 && absD > avg * 3.2;
      const continuousTimeout = timeSinceMove >= 4000;

      if (isNewGestureByPause || isClearPush || continuousTimeout) {
        const dir = delta > 0 ? 1 : -1;
        const next = animRef.current.currentSection + dir;
        if (next >= 0 && next < SECTION_COUNT) {
          goToSection(next);
        }
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (cartOpen) {
        if (e.key === 'Escape') setCartOpen(false);
        return;
      }
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      const a = animRef.current;
      if (e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === ' ') {
        e.preventDefault();
        goToSection(Math.min(SECTION_COUNT - 1, a.currentSection + 1));
      } else if (e.key === 'ArrowUp' || e.key === 'PageUp') {
        e.preventDefault();
        goToSection(Math.max(0, a.currentSection - 1));
      } else if (e.key === 'Home') {
        e.preventDefault();
        goToSection(0);
      } else if (e.key === 'End') {
        e.preventDefault();
        goToSection(SECTION_COUNT - 1);
      } else if (e.key === 'ArrowLeft') {
        a.inertiaActive = true;
        a.dragVelocity = -0.0045;
        a.dragLastT = performance.now();
        kickLoop();
      } else if (e.key === 'ArrowRight') {
        a.inertiaActive = true;
        a.dragVelocity = 0.0045;
        a.dragLastT = performance.now();
        kickLoop();
      }
    };

    // Touch swipe anywhere vertically > 36px moves one section
    const onTouchStart = (e: TouchEvent) => {
      if (cartOpen || e.touches.length !== 1) return;
      touchRef.current.active = true;
      touchRef.current.startY = e.touches[0].clientY;
      touchRef.current.swiped = false;
    };

    const onTouchMove = (e: TouchEvent) => {
      if (!touchRef.current.active || cartOpen || e.touches.length !== 1) return;
      const dy = touchRef.current.startY - e.touches[0].clientY;
      if (!touchRef.current.swiped && Math.abs(dy) > 36) {
        touchRef.current.swiped = true;
        const dir = dy > 0 ? 1 : -1;
        const next = animRef.current.currentSection + dir;
        if (next >= 0 && next < SECTION_COUNT) {
          goToSection(next);
        }
      }
    };

    const onTouchEnd = (e: TouchEvent) => {
      if (touchRef.current.swiped) {
        e.preventDefault();
      }
      touchRef.current.active = false;
      touchRef.current.swiped = false;
    };

    // Bottle pointer drag rotation + click-to-uncap-and-spray!
    const onPointerDown = (e: PointerEvent) => {
      if (cartOpen || e.pointerType === 'touch') return;
      const target = e.target as HTMLElement | null;
      if (target && target.closest('button, a, [role="dialog"], [role="button"]')) return;
      if (!isPointOnBottle(e.clientX, e.clientY)) return;

      const a = animRef.current;
      a.dragActive = true;
      a.inertiaActive = false;
      a.selfTurnActive = false;
      a.dragLastX = e.clientX;
      a.dragLastT = performance.now();
      a.dragVelocity = 0;
      a.pointerDownX = e.clientX;
      a.pointerDownY = e.clientY;
      a.pointerMoved = false;
      setCursorMode('grabbing');
      kickLoop();
    };

    const onPointerMove = (e: PointerEvent) => {
      if (cartOpen) return;
      const a = animRef.current;
      if (a.dragActive) {
        if (
          Math.hypot(e.clientX - a.pointerDownX, e.clientY - a.pointerDownY) > 7
        ) {
          a.pointerMoved = true;
        }
        const now = performance.now();
        const dx = e.clientX - a.dragLastX;
        const dt = Math.max(1, now - a.dragLastT);
        const u = computeU(window.innerWidth, window.innerHeight);
        const pose = getPose(
          a.inTransition ? a.toSection : a.currentSection,
          window.innerWidth <= window.innerHeight
        );
        const unitPx = Math.max(1, pose.s * u);
        const dRad = (dx / unitPx) * 1.05;
        a.manualYaw += dRad;
        a.dragVelocity = Math.max(-0.012, Math.min(0.012, dRad / dt));
        a.dragLastX = e.clientX;
        a.dragLastT = now;
        kickLoop();
      } else if (e.pointerType !== 'touch') {
        const over = isPointOnBottle(e.clientX, e.clientY);
        const target = e.target as HTMLElement | null;
        const overBtn = Boolean(target?.closest('button, a, [role="button"]'));
        setCursorMode(over && !overBtn ? 'grab' : 'default');
      }
    };

    const onPointerUp = () => {
      const a = animRef.current;
      if (!a.dragActive) return;
      a.dragActive = false;
      a.dragLastT = performance.now();
      if (!a.pointerMoved) {
        // Quick clean click on the perfume bottle pops the cap off and sprays mist!
        a.dragVelocity = 0;
        triggerSpray();
      } else if (Math.abs(a.dragVelocity) > 0.0001) {
        a.inertiaActive = true;
      }
      setCursorMode('grab');
      kickLoop();
    };

    window.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: false });
    window.addEventListener('touchend', onTouchEnd);
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    return () => {
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };
  }, [cartOpen, goToSection, isPointOnBottle, kickLoop, triggerSpray]);

  const handleAddIris = () => {
    handleAddToCart(FRAGRANCES['isolvie-iris']);
    setIrisAdded(true);
    window.setTimeout(() => setIrisAdded(false), 1400);
  };

  const handleDawnSwitch = (targetNight: boolean) => {
    autoNightCancelledRef.current = true;
    clearAutoNight();
    setNightTarget(targetNight ? 1 : 0, 310);
  };

  const nextLabel = NEXT_LABELS[navSection] ?? 'Notes';
  const isLastSection = navSection === SECTION_COUNT - 1;

  return (
    <div
      className="fixed inset-0 overflow-hidden"
      style={{ cursor: cursorMode }}
    >
      {/* Layer 1: Day background */}
      <div className="stage-bg-day fixed inset-0 z-0 pointer-events-none" />

      {/* Layer 2: Velvet plum night background (default across entire site) */}
      <div
        ref={nightBgRef}
        className="stage-bg-night fixed inset-0 z-[1] pointer-events-none"
        style={{ opacity: 1 }}
      />

      {/* Layer 2.5: Site-wide smooth 3D parallax falling main-ingredient background */}
      {(() => {
        const activeFrag =
          displaySection <= 3
            ? FRAGRANCES['isolvie-iris']
            : displaySection === 4
            ? FRAGRANCES[selectedArchiveHouse]
            : displaySection === 5
            ? FRAGRANCES['shumukh']
            : displaySection === 6
            ? FRAGRANCES['frederic-malle']
            : displaySection === 7
            ? FRAGRANCES['morreale-paris']
            : FRAGRANCES[activeVaultId] ?? FRAGRANCES['creed-aventus'];
        return (
          <Ambient3DBackground
            isNight={isNightUI}
            reducedMotion={reducedMotion}
            accentHex={activeFrag.swatchHex}
            ingredient={activeFrag.ingredient}
          />
        );
      })()}

      {/* Layer 3: Four original Isolvie sections + four new 3D Maison sections */}
      <main className="fixed inset-0 z-[2]">
        {/* ===== SECTION 1: THE BOTTLE (Exact Isolvie Iris spec) ===== */}
        <section
          ref={(el) => {
            sectionRefs.current[0] = el;
          }}
          aria-label="Isolvie Iris bottle"
          className="absolute inset-0"
          style={{ opacity: 1, visibility: 'visible' }}
        >
          {/* Flowers (exact sheet sprite cutouts & placements) */}
          {isUpright ? (
            <>
              <div
                className="flower-sprite flower-right absolute"
                style={{
                  width: 'calc(262 * var(--u))',
                  height: 'calc(262 * var(--u))',
                  left: 'calc(-116 * var(--u))',
                  bottom: 'calc(158 * var(--u))',
                  transform: 'rotate(14deg)',
                }}
              />
              <div
                className="flower-sprite flower-left absolute"
                style={{
                  width: 'calc(262 * var(--u))',
                  height: 'calc(262 * var(--u))',
                  right: 'calc(-118 * var(--u))',
                  top: 'calc(50% - 330 * var(--u))',
                  transform: 'rotate(-4deg)',
                }}
              />
              <div
                className="flower-sprite flower-curled absolute"
                style={{
                  width: 'calc(94 * var(--u))',
                  height: 'calc(94 * var(--u))',
                  left: 'calc(50% - 146 * var(--u))',
                  top: 'calc(50% - 226 * var(--u))',
                }}
              />
              <div
                className="flower-sprite flower-flat absolute"
                style={{
                  width: 'calc(112 * var(--u))',
                  height: 'calc(112 * var(--u))',
                  left: 'calc(50% + 62 * var(--u))',
                  top: 'calc(50% + 158 * var(--u))',
                }}
              />
            </>
          ) : (
            <>
              <div
                className="flower-sprite flower-right absolute"
                style={{
                  width: 'calc(540 * var(--u))',
                  height: 'calc(540 * var(--u))',
                  left: 'calc(-226 * var(--u))',
                  bottom: 'calc(120 * var(--u))',
                  transform: 'rotate(14deg)',
                }}
              />
              <div
                className="flower-sprite flower-left absolute"
                style={{
                  width: 'calc(500 * var(--u))',
                  height: 'calc(500 * var(--u))',
                  right: 'calc(-232 * var(--u))',
                  top: 'calc(70 * var(--u))',
                  transform: 'rotate(-4deg)',
                }}
              />
              <div
                className="flower-sprite flower-curled absolute"
                style={{
                  width: 'calc(200 * var(--u))',
                  height: 'calc(200 * var(--u))',
                  left: 'calc(50% - 456 * var(--u))',
                  top: 'calc(50% - 370 * var(--u))',
                }}
              />
              <div
                className="flower-sprite flower-flat absolute"
                style={{
                  width: 'calc(230 * var(--u))',
                  height: 'calc(230 * var(--u))',
                  left: 'calc(50% + 236 * var(--u))',
                  top: 'calc(50% + 188 * var(--u))',
                }}
              />
            </>
          )}

          {/* Giant word "Iris" split around the bottle */}
          {isUpright ? (
            <h1 aria-label="Iris" className="font-display m-0 p-0">
              <span
                className="absolute leading-none whitespace-nowrap"
                style={{
                  fontSize: 'calc(150 * var(--u))',
                  fontWeight: 400,
                  letterSpacing: '-0.02em',
                  lineHeight: 0,
                  top: 'calc(50% + 4 * var(--u))',
                  right: 'calc(50% + 77 * var(--u))',
                }}
              >
                Ir
              </span>
              <span
                className="absolute leading-none whitespace-nowrap"
                style={{
                  fontSize: 'calc(150 * var(--u))',
                  fontWeight: 400,
                  letterSpacing: '-0.02em',
                  lineHeight: 0,
                  top: 'calc(50% + 4 * var(--u))',
                  left: 'calc(50% + 93 * var(--u))',
                }}
              >
                is
              </span>
            </h1>
          ) : (
            <h1 aria-label="Iris" className="font-display m-0 p-0">
              <span
                className="absolute leading-none whitespace-nowrap"
                style={{
                  fontSize: 'calc(424 * var(--u))',
                  fontWeight: 400,
                  letterSpacing: '-0.02em',
                  lineHeight: 0,
                  top: 'calc(50% + 14 * var(--u))',
                  right: 'calc(50% + 184 * var(--u))',
                }}
              >
                Ir
              </span>
              <span
                className="absolute leading-none whitespace-nowrap"
                style={{
                  fontSize: 'calc(424 * var(--u))',
                  fontWeight: 400,
                  letterSpacing: '-0.02em',
                  lineHeight: 0,
                  top: 'calc(50% + 14 * var(--u))',
                  left: 'calc(50% + 222 * var(--u))',
                }}
              >
                is
              </span>
            </h1>
          )}

          {/* Product name "Iris eau de parfum" */}
          <p
            className="font-display absolute whitespace-nowrap m-0"
            style={
              isUpright
                ? {
                    left: 'calc(20 * var(--u))',
                    top: 'calc(50% - 292 * var(--u))',
                    fontSize: 'calc(31 * var(--u))',
                    fontWeight: 430,
                    letterSpacing: '-0.05em',
                  }
                : {
                    right: 'calc(104 * var(--u))',
                    top: 'calc(50% - 292 * var(--u))',
                    fontSize: 'calc(47 * var(--u))',
                    fontWeight: 430,
                    letterSpacing: '-0.05em',
                  }
            }
          >
            Iris eau de parfum
          </p>

          {/* Primary Add bottle button */}
          <button
            type="button"
            onClick={handleAddIris}
            className="pill-action absolute left-1/2 -translate-x-1/2 rounded-full flex items-center justify-center font-medium cursor-pointer"
            style={
              isUpright
                ? {
                    width: 'calc(232 * var(--u))',
                    height: 'max(38px, calc(50 * var(--u)))',
                    bottom: 'calc(104 * var(--u))',
                    fontSize: 'calc(16 * var(--u))',
                    gap: '0.75em',
                  }
                : {
                    width: 'calc(328 * var(--u))',
                    height: 'max(38px, calc(64 * var(--u)))',
                    bottom: 'calc(48 * var(--u))',
                    fontSize: 'calc(21 * var(--u))',
                    gap: '0.75em',
                  }
            }
          >
            <span>{irisAdded ? 'Bottle set' : 'Add bottle'}</span>
            <span aria-hidden="true">—</span>
            <span className="tabular-nums">$96</span>
          </button>
        </section>

        {/* ===== SECTION 2: NOTES (Exact Isolvie spec) ===== */}
        <section
          ref={(el) => {
            sectionRefs.current[1] = el;
          }}
          aria-label="Behind the bloom"
          className="absolute inset-0"
          style={{ opacity: 0, visibility: 'hidden' }}
        >
          <div
            className="absolute"
            style={
              isUpright
                ? {
                    left: 'max(24px, calc(50% - 171 * var(--u)))',
                    width: 'min(calc(100vw - 48px), calc(342 * var(--u)))',
                    top: 'calc(50% - 326 * var(--u))',
                  }
                : {
                    left: 'calc(50% - 598 * var(--u))',
                    width: 'calc(528 * var(--u))',
                    top: 'calc(50% - 4 * var(--u))',
                    transform: 'translateY(-50%)',
                  }
            }
          >
            <h2
              className="font-display m-0 whitespace-nowrap"
              style={{
                fontSize: isUpright ? 'calc(47 * var(--u))' : 'calc(84 * var(--u))',
                fontWeight: 430,
                letterSpacing: '-0.052em',
                lineHeight: 1,
              }}
            >
              Behind the bloom
            </h2>

            <div
              className="border-t"
              style={{
                marginTop: isUpright ? 'calc(16 * var(--u))' : 'calc(38 * var(--u))',
                borderColor: 'var(--fg-line)',
              }}
            >
              {IRIS_NOTES.map((note) => {
                const isOpen = openNoteId === note.id;
                return (
                  <div
                    key={note.id}
                    className="border-b"
                    style={{ borderColor: 'var(--fg-line)' }}
                  >
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenNoteId(isOpen ? null : note.id)}
                      className="accordion-trigger w-full flex items-center justify-between text-left cursor-pointer"
                      style={{
                        paddingTop: isUpright
                          ? 'calc(10 * var(--u))'
                          : 'calc(20 * var(--u))',
                        paddingBottom: isUpright
                          ? 'calc(11 * var(--u))'
                          : 'calc(22 * var(--u))',
                      }}
                    >
                      <span
                        className="font-display accordion-title-text"
                        style={{
                          fontSize: isUpright
                            ? 'calc(24 * var(--u))'
                            : 'calc(42 * var(--u))',
                          fontWeight: 430,
                          letterSpacing: '-0.045em',
                          lineHeight: 1.08,
                        }}
                      >
                        {note.title}
                      </span>
                      <svg
                        viewBox="0 0 18 18"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={1.5}
                        strokeLinecap="round"
                        className="shrink-0"
                        style={{
                          width: isUpright ? '14px' : 'calc(18 * var(--u))',
                          height: isUpright ? '14px' : 'calc(18 * var(--u))',
                        }}
                      >
                        <line x1="1" y1="9" x2="17" y2="9" />
                        <line
                          className="plus-icon-vert"
                          x1="9"
                          y1="1"
                          x2="9"
                          y2="17"
                        />
                      </svg>
                    </button>
                    <div className="accordion-body" data-open={isOpen}>
                      <div className="accordion-inner">
                        <p
                          className="m-0"
                          style={{
                            fontSize: isUpright
                              ? 'max(11px, calc(14 * var(--u)))'
                              : 'max(12px, calc(20 * var(--u)))',
                            lineHeight: 1.35,
                            paddingBottom: isUpright
                              ? 'calc(12 * var(--u))'
                              : 'calc(22 * var(--u))',
                          }}
                        >
                          {note.body}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ===== SECTION 3: WEARING (Exact Isolvie spec) ===== */}
        <section
          ref={(el) => {
            sectionRefs.current[2] = el;
          }}
          aria-label="The veil"
          className="absolute inset-0"
          style={{ opacity: 0, visibility: 'hidden' }}
        >
          {/* Left-facing iris */}
          <div
            className="flower-sprite flower-left absolute"
            style={
              isUpright
                ? {
                    width: 'calc(250 * var(--u))',
                    height: 'calc(250 * var(--u))',
                    right: 'calc(-128 * var(--u))',
                    top: 'calc(50% - 300 * var(--u))',
                    transform: 'rotate(-4deg)',
                  }
                : {
                    width: 'calc(560 * var(--u))',
                    height: 'calc(560 * var(--u))',
                    right: 'calc(-216 * var(--u))',
                    top: 'calc(50% - 368 * var(--u))',
                    transform: 'rotate(-4deg)',
                  }
            }
          />

          <div
            className="absolute"
            style={
              isUpright
                ? {
                    left: 'max(24px, calc(50% - 171 * var(--u)))',
                    top: 'calc(50% + 156 * var(--u))',
                  }
                : {
                    left: 'calc(50% - 598 * var(--u))',
                    top: 'calc(50% - 128 * var(--u))',
                  }
            }
          >
            <h2
              className="font-display m-0"
              style={{
                fontSize: isUpright ? 'calc(52 * var(--u))' : 'calc(122 * var(--u))',
                fontWeight: 430,
                letterSpacing: '-0.052em',
                lineHeight: 1,
              }}
            >
              The veil
            </h2>
            <p
              className="m-0"
              style={{
                marginTop: isUpright ? 'calc(16 * var(--u))' : 'calc(34 * var(--u))',
                fontSize: isUpright
                  ? 'max(13px, calc(17 * var(--u)))'
                  : 'max(13px, calc(28 * var(--u)))',
                lineHeight: 1.48,
              }}
            >
              One spray in the air,
              <br />
              then walk slowly through it.
            </p>
          </div>
        </section>

        {/* ===== SECTION 4: DAWN & DARK (Exact Isolvie spec) ===== */}
        <section
          ref={(el) => {
            sectionRefs.current[3] = el;
          }}
          aria-label="Dawn and dark"
          className="absolute inset-0"
          style={{ opacity: 0, visibility: 'hidden' }}
        >
          {/* Disc */}
          <div
            className="dawn-disc rounded-full absolute pointer-events-none"
            style={
              isUpright
                ? {
                    width: 'calc(330 * var(--u))',
                    height: 'calc(330 * var(--u))',
                    left: '50%',
                    top: 'calc(50% - 128 * var(--u))',
                    transform: 'translate(-50%, -50%)',
                  }
                : {
                    width: 'calc(656 * var(--u))',
                    height: 'calc(656 * var(--u))',
                    left: 'calc(50% + 294 * var(--u))',
                    top: 'calc(50% + 14 * var(--u))',
                    transform: 'translate(-50%, -50%)',
                  }
            }
          >
            {/* Night glow overlay whose opacity tracks night amount */}
            <div
              ref={discGlowRef}
              className="absolute inset-0 rounded-full pointer-events-none"
              style={{
                opacity: 1,
                boxShadow:
                  '0 0 calc(34 * var(--u)) rgba(246, 190, 190, 0.62), 0 0 calc(120 * var(--u)) rgba(206, 92, 128, 0.55)',
              }}
            />
          </div>

          {/* Flat petal */}
          <div
            className="flower-sprite flower-flat absolute"
            style={
              isUpright
                ? {
                    width: 'calc(110 * var(--u))',
                    height: 'calc(110 * var(--u))',
                    left: 'calc(50% + 96 * var(--u))',
                    top: 'calc(50% - 318 * var(--u))',
                  }
                : {
                    width: 'calc(230 * var(--u))',
                    height: 'calc(230 * var(--u))',
                    left: 'calc(50% + 530 * var(--u))',
                    top: 'calc(50% - 322 * var(--u))',
                  }
            }
          />

          {/* Copy column */}
          <div
            className="absolute"
            style={{
              ...(isUpright
                ? {
                    left: 'max(24px, calc(50% - 171 * var(--u)))',
                    width: 'min(calc(100vw - 48px), calc(342 * var(--u)))',
                    top: 'calc(50% + 76 * var(--u))',
                  }
                : {
                    left: 'calc(50% - 598 * var(--u))',
                    top: 'calc(50% - 158 * var(--u))',
                    width: 'calc(500 * var(--u))',
                  }),
              color: 'var(--fg)',
            }}
          >
            <h2
              className="font-display m-0 whitespace-nowrap"
              style={{
                fontSize: isUpright ? 'calc(52 * var(--u))' : 'calc(92 * var(--u))',
                fontWeight: 430,
                letterSpacing: '-0.052em',
                lineHeight: 1,
              }}
            >
              Dawn &amp; dark
            </h2>

            {/* Switch with sliding thumb */}
            <div
              className="relative inline-flex items-center rounded-full border p-[3px]"
              style={{
                marginTop: isUpright ? 'calc(20 * var(--u))' : 'calc(34 * var(--u))',
                height: isUpright
                  ? 'max(36px, calc(46 * var(--u)))'
                  : 'max(36px, calc(74 * var(--u)))',
                borderColor: 'var(--fg-line)',
              }}
            >
              <div
                aria-hidden="true"
                className="absolute top-[3px] bottom-[3px] left-[3px] rounded-full"
                style={{
                  width: isUpright ? 'calc(112 * var(--u))' : 'calc(196 * var(--u))',
                  backgroundColor: isNightUI ? '#f6ead9' : '#5e0b26',
                  transform: isNightUI ? 'translateX(100%)' : 'translateX(0%)',
                  transition:
                    'transform 0.31s cubic-bezier(0.45, 0.05, 0.25, 1), background-color 0.31s ease',
                }}
              />
              <button
                type="button"
                aria-pressed={!isNightUI}
                onClick={() => handleDawnSwitch(false)}
                className="relative z-10 h-full font-medium cursor-pointer flex items-center justify-center"
                style={{
                  width: isUpright ? 'calc(112 * var(--u))' : 'calc(196 * var(--u))',
                  fontSize: isUpright ? 'calc(15 * var(--u))' : 'calc(25 * var(--u))',
                  color: '#f6ead9',
                  transition: 'color 0.31s ease',
                }}
              >
                Daytime
              </button>
              <button
                type="button"
                aria-pressed={isNightUI}
                onClick={() => handleDawnSwitch(true)}
                className="relative z-10 h-full font-medium cursor-pointer flex items-center justify-center"
                style={{
                  width: isUpright ? 'calc(112 * var(--u))' : 'calc(196 * var(--u))',
                  fontSize: isUpright ? 'calc(15 * var(--u))' : 'calc(25 * var(--u))',
                  color: '#5e0b26',
                  transition: 'color 0.31s ease',
                }}
              >
                Tonight
              </button>
            </div>

            {/* Crossfading lines sharing one place */}
            <div
              className="relative"
              style={{
                marginTop: isUpright ? 'calc(18 * var(--u))' : 'calc(34 * var(--u))',
                minHeight: '3.2em',
                fontSize: isUpright
                  ? 'max(13px, calc(17 * var(--u)))'
                  : 'max(13px, calc(28 * var(--u)))',
                lineHeight: 1.48,
              }}
            >
              <p
                className="m-0 absolute inset-x-0 top-0"
                style={{
                  opacity: isNightUI ? 0 : 1,
                  transition: 'opacity 0.2s ease',
                }}
              >
                One spray on each wrist, light enough for a long day.
              </p>
              <p
                className="m-0 absolute inset-x-0 top-0"
                style={{
                  opacity: isNightUI ? 1 : 0,
                  transition: 'opacity 0.2s ease',
                }}
              >
                Two sprays on the collarbone, just before you leave.
              </p>
            </div>
          </div>
        </section>

        {/* ===== SECTION 5: LATTAFA & ARMANI ===== */}
        <section
          ref={(el) => {
            sectionRefs.current[4] = el;
          }}
          aria-label="Lattafa and Armani collection"
          className="absolute inset-0"
          style={{ opacity: 0, visibility: 'hidden' }}
        >
          <SectionLattafaArmani
            isUpright={isUpright}
            isActive={displaySection === 4}
            reducedMotion={reducedMotion}
            selectedHouse={selectedArchiveHouse}
            onSelectHouse={handleSelectArchiveHouse}
            onAdd={handleAddToCart}
            onOpenCart={() => setCartOpen(true)}
            onSpray={triggerSpray}
          />
        </section>

        {/* ===== SECTION 6: SHUMUKH ===== */}
        <section
          ref={(el) => {
            sectionRefs.current[5] = el;
          }}
          aria-label="Shumukh — The Spirit of Dubai"
          className="absolute inset-0"
          style={{ opacity: 0, visibility: 'hidden' }}
        >
          <SectionShumukh
            isUpright={isUpright}
            isActive={displaySection === 5}
            reducedMotion={reducedMotion}
            onAdd={handleAddToCart}
            onOpenCart={() => setCartOpen(true)}
            onSpray={triggerSpray}
          />
        </section>

        {/* ===== SECTION 7: FREDERIC MALLE ===== */}
        <section
          ref={(el) => {
            sectionRefs.current[6] = el;
          }}
          aria-label="Frederic Malle Portrait of a Lady"
          className="absolute inset-0"
          style={{ opacity: 0, visibility: 'hidden' }}
        >
          <SectionFredericMalle
            isUpright={isUpright}
            isActive={displaySection === 6}
            reducedMotion={reducedMotion}
            onAdd={handleAddToCart}
            onOpenCart={() => setCartOpen(true)}
            onSpray={triggerSpray}
          />
        </section>

        {/* ===== SECTION 8: LE MONDE SUR MESURE BY MORREALE PARIS ===== */}
        <section
          ref={(el) => {
            sectionRefs.current[7] = el;
          }}
          aria-label="Le Monde sur Mesure by Morreale Paris"
          className="absolute inset-0"
          style={{ opacity: 0, visibility: 'hidden' }}
        >
          <SectionMorreale
            isUpright={isUpright}
            isActive={displaySection === 7}
            reducedMotion={reducedMotion}
            selectedFinish={selectedFinish}
            onSelectFinish={handleSelectMorrealeFinish}
            onAdd={handleAddToCart}
            onOpenCart={() => setCartOpen(true)}
            onSpray={triggerSpray}
          />
        </section>

        {/* ===== SECTION 9: COMPLETE VAULT (16 PERFUMES) ===== */}
        <section
          ref={(el) => {
            sectionRefs.current[8] = el;
          }}
          aria-label="Complete perfume vault"
          className="absolute inset-0"
          style={{ opacity: 0, visibility: 'hidden' }}
        >
          <SectionCollectionVault
            isUpright={isUpright}
            isActive={displaySection === 8}
            reducedMotion={reducedMotion}
            onAdd={handleAddToCart}
            onOpenCart={() => setCartOpen(true)}
            onSpray={triggerSpray}
            activeVaultId={activeVaultId}
            onSelectVaultPerfume={handleSelectVaultPerfume}
          />
        </section>
      </main>

      {/* Layer 4: Full-screen transparent WebGL2 bottle canvas (no pointer events) */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="fixed inset-0 z-[5] pointer-events-none"
      />

      {/* Layer 4.5: Volumetric perfume spray mist burst canvas */}
      <SprayMistOverlay ref={sprayRef} />

      {/* Layer 5: Permanent Navigation Bar */}
      <nav
        ref={navRef}
        aria-label="Primary navigation"
        className="fixed top-0 left-0 right-0 z-[20] grid items-center"
        style={
          isUpright
            ? {
                height: 'max(52px, calc(58 * var(--u)))',
                paddingLeft: 'max(18px, calc(20 * var(--u)))',
                paddingRight: 'max(18px, calc(20 * var(--u)))',
                gridTemplateColumns: 'auto 1fr auto',
                gap: 'calc(12 * var(--u))',
                color: 'var(--fg)',
              }
            : {
                height: 'max(52px, calc(96 * var(--u)))',
                paddingLeft: 'max(18px, calc(52 * var(--u)))',
                paddingRight: 'max(18px, calc(52 * var(--u)))',
                gridTemplateColumns: '1fr auto 1fr',
                fontSize: 'max(12px, calc(17.5 * var(--u)))',
                fontWeight: 560,
                color: 'var(--fg)',
              }
        }
      >
        {isUpright ? (
          <>
            <button
              type="button"
              onClick={() => goToSection(0)}
              className="font-display cursor-pointer bg-transparent border-0 p-0 text-left whitespace-nowrap shrink-0"
              style={{
                fontSize: 'max(26px, calc(26 * var(--u)))',
                fontWeight: 430,
                letterSpacing: '-0.055em',
                color: 'inherit',
              }}
            >
              Isolvie
            </button>
            <div
              className="flex items-center justify-center"
              style={{
                gap: 'calc(12 * var(--u))',
                fontSize: 'max(11px, calc(12 * var(--u)))',
                fontWeight: 560,
              }}
            >
              <button
                type="button"
                className="nav-link"
                data-active={navSection === 1}
                onClick={() => goToSection(1)}
              >
                Notes
              </button>
              <button
                type="button"
                className="nav-link"
                data-active={navSection === 2}
                onClick={() => goToSection(2)}
              >
                Wearing
              </button>
              <button
                type="button"
                className="nav-link"
                data-active={navSection >= 4 && navSection <= 7}
                onClick={() => goToSection(4)}
              >
                Archive
              </button>
              <button
                type="button"
                className="nav-link"
                data-active={navSection === 8}
                onClick={() => goToSection(8)}
              >
                Vault
              </button>
            </div>
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label={`Open cart, ${totalCartCount} items`}
              className="inline-flex items-center gap-[5px] cursor-pointer bg-transparent border-0 p-0 whitespace-nowrap shrink-0"
              style={{
                fontSize: 'max(11px, calc(12 * var(--u)))',
                color: 'inherit',
              }}
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.5}
                strokeLinecap="round"
                strokeLinejoin="round"
                style={{ width: '1.25em', height: '1.25em' }}
              >
                <path d="M6 7h12l1 13H5L6 7z" />
                <path d="M9 7V5a3 3 0 0 1 6 0v2" />
              </svg>
              <span className="font-medium tabular-nums">
                {viewport.w < 360 ? `(${totalCartCount})` : `Cart (${totalCartCount})`}
              </span>
            </button>
          </>
        ) : (
          <>
            {/* Left links */}
            <div
              className="flex items-center"
              style={{ gap: 'calc(40 * var(--u))' }}
            >
              <button
                type="button"
                className="nav-link"
                data-active={navSection === 1}
                onClick={() => goToSection(1)}
              >
                Notes
              </button>
              <button
                type="button"
                className="nav-link"
                data-active={navSection === 2}
                onClick={() => goToSection(2)}
              >
                Wearing
              </button>
              <button
                type="button"
                className="nav-link"
                data-active={false}
                onClick={() => goToSection(0)}
              >
                Bottle
              </button>
              <button
                type="button"
                className="nav-link"
                data-active={navSection >= 4 && navSection <= 7}
                onClick={() => goToSection(4)}
              >
                Archive
              </button>
              <button
                type="button"
                className="nav-link"
                data-active={navSection === 8}
                onClick={() => goToSection(8)}
              >
                Vault (16)
              </button>
            </div>

            {/* Center wordmark */}
            <button
              type="button"
              onClick={() => goToSection(0)}
              className="font-display cursor-pointer bg-transparent border-0 p-0 whitespace-nowrap shrink-0"
              style={{
                fontSize: 'max(30px, calc(56 * var(--u)))',
                fontWeight: 430,
                letterSpacing: '-0.055em',
                lineHeight: 1,
                color: 'inherit',
              }}
            >
              Isolvie
            </button>

            {/* Right links */}
            <div
              className="flex items-center justify-end"
              style={{ gap: 'calc(40 * var(--u))' }}
            >
              <button
                type="button"
                className="nav-link"
                data-active={navSection === 3}
                onClick={() => goToSection(3)}
              >
                Dawn &amp; dark
              </button>
              <button
                type="button"
                onClick={() => setCartOpen(true)}
                className="nav-link inline-flex items-center gap-[0.45em]"
                aria-label={`Open cart, ${totalCartCount} items`}
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.5}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  style={{ width: '1.25em', height: '1.25em' }}
                >
                  <path d="M6 7h12l1 13H5L6 7z" />
                  <path d="M9 7V5a3 3 0 0 1 6 0v2" />
                </svg>
                <span className="font-medium tabular-nums">
                  Cart ({totalCartCount})
                </span>
              </button>
            </div>
          </>
        )}
      </nav>

      {/* Subtle right-edge 8-stage index rail (desktop landscape) */}
      {!isUpright && (
        <div
          ref={railRef}
          aria-label="Section index"
          className="fixed z-[20] top-1/2 -translate-y-1/2 flex flex-col items-end gap-[14px]"
          style={{ right: 'calc(22 * var(--u))', color: 'var(--fg)' }}
        >
          {SECTION_NAMES.map((name, idx) => {
            const active = navSection === idx;
            return (
              <button
                key={name}
                type="button"
                aria-label={`Go to ${name}`}
                title={name}
                onClick={() => goToSection(idx)}
                className="group flex items-center gap-2 cursor-pointer bg-transparent border-0 p-1"
              >
                <span
                  aria-hidden="true"
                  className="transition-all duration-300"
                  style={{
                    display: 'block',
                    height: '1.5px',
                    width: active ? '22px' : '9px',
                    backgroundColor: 'currentColor',
                    opacity: active ? 0.95 : 0.34,
                  }}
                />
              </button>
            );
          })}
        </div>
      )}

      {/* Bottom Left Control: Next section circle + arrow */}
      <button
        ref={bottomLeftRef}
        type="button"
        onClick={handleNextSection}
        data-flip={isLastSection}
        className="next-btn fixed z-[20] flex items-center bg-transparent border-0 p-0 cursor-pointer"
        style={
          isUpright
            ? {
                left: 'calc(18 * var(--u))',
                bottom: 'calc(22 * var(--u))',
                gap: 'calc(10 * var(--u))',
                fontSize: 'max(11px, calc(12.5 * var(--u)))',
                fontWeight: 500,
                color: 'var(--fg)',
              }
            : {
                left: 'calc(52 * var(--u))',
                bottom: 'calc(40 * var(--u))',
                height: 'calc(64 * var(--u))',
                gap: 'calc(18 * var(--u))',
                fontSize: 'calc(18.5 * var(--u))',
                fontWeight: 500,
                color: 'var(--fg)',
              }
        }
      >
        <span
          className="next-circle rounded-full border flex items-center justify-center shrink-0"
          style={{
            width: isUpright ? 'calc(42 * var(--u))' : 'calc(62 * var(--u))',
            height: isUpright ? 'calc(42 * var(--u))' : 'calc(62 * var(--u))',
            borderColor: 'var(--fg-line)',
          }}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.5}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="next-arrow"
            style={{
              width: isUpright ? '16px' : 'calc(22 * var(--u))',
              height: isUpright ? '16px' : 'calc(22 * var(--u))',
            }}
          >
            <line x1="12" y1="5" x2="12" y2="19" />
            <polyline points="6 13 12 19 18 13" />
          </svg>
        </span>
        <span className="whitespace-nowrap">{nextLabel}</span>
      </button>

      {/* Bottom Right Controls: Spray (pop cap) + Turn it yourself */}
      <div
        className="fixed z-[20] flex items-center"
        style={
          isUpright
            ? {
                right: 'calc(18 * var(--u))',
                bottom: 'calc(22 * var(--u))',
                height: 'calc(42 * var(--u))',
                gap: 'calc(14 * var(--u))',
                color: 'var(--fg)',
              }
            : {
                right: 'calc(52 * var(--u))',
                bottom: 'calc(40 * var(--u))',
                height: 'calc(64 * var(--u))',
                gap: 'calc(28 * var(--u))',
                color: 'var(--fg)',
              }
        }
      >
        <button
          type="button"
          onClick={() => triggerSpray()}
          title="Click bottle or press here to remove cap and spray"
          className="flex items-center bg-transparent border-0 p-0 cursor-pointer transition-opacity hover:opacity-75"
          style={{
            gap: isUpright ? 'calc(5 * var(--u))' : 'calc(10 * var(--u))',
            fontSize: isUpright ? 'max(11px, calc(12.5 * var(--u)))' : 'calc(18.5 * var(--u))',
            fontWeight: 500,
            color: 'inherit',
          }}
        >
          <Wind
            strokeWidth={1.5}
            style={{
              width: isUpright ? '16px' : 'calc(24 * var(--u))',
              height: isUpright ? '16px' : 'calc(24 * var(--u))',
            }}
          />
          <span className="whitespace-nowrap">Spray</span>
        </button>

        <button
          ref={bottomRightRef}
          type="button"
          onClick={handleTurnYourself}
          className="turn-btn flex items-center bg-transparent border-0 p-0 cursor-pointer"
          style={{
            gap: isUpright ? 'calc(6 * var(--u))' : 'calc(14 * var(--u))',
            fontSize: isUpright ? 'max(11px, calc(12.5 * var(--u)))' : 'calc(18.5 * var(--u))',
            fontWeight: 500,
            color: 'var(--fg)',
          }}
        >
          <svg
            viewBox="0 0 28 28"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.5}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="turn-icon shrink-0"
            style={{
              width: isUpright ? '17px' : 'calc(27 * var(--u))',
              height: isUpright ? '17px' : 'calc(27 * var(--u))',
            }}
          >
            <path d="M5 13a9 9 0 0 1 15.6-6.1L23 9" />
            <polyline points="23 4 23 9 18 9" />
            <path d="M23 15a9 9 0 0 1-15.6 6.1L5 19" />
            <polyline points="5 24 5 19 10 19" />
          </svg>
          <span className="whitespace-nowrap">Turn it yourself</span>
        </button>
      </div>

      {/* Slide-over Cart Drawer */}
      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        entries={cart}
        onUpdateQty={handleUpdateQty}
        onRemove={handleRemoveCart}
        onClear={() => setCart([])}
        isNight={isNightUI}
      />
    </div>
  );
}
