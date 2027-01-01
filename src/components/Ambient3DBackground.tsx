import { useEffect, useRef } from 'react';
import { IngredientType } from '../data/fragrances';

interface Ambient3DBackgroundProps {
  isNight: boolean;
  reducedMotion: boolean;
  accentHex?: string;
  ingredient: IngredientType;
}

interface IngredientParticle {
  x: number; // normalized -1.2..1.2
  y: number; // normalized -1.2..1.2
  z: number; // depth 0.4..2.3
  vx: number;
  vy: number;
  swayAmp: number;
  swayFreq: number;
  rotZ: number;
  rotZSpeed: number;
  tumbleX: number; // 3D tumble phase for foreshortening
  tumbleSpeed: number;
  size: number;
  alpha: number;
  variant: number; // 0 or 1 (e.g. coffee bean vs cinnamon stick)
  phase: number;
}

interface GlowOrb {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  phase: number;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const num = parseInt(clean.length === 3 ? clean.replace(/(.)/g, '$1$1') : clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

// Draws each perfume's real signature main ingredient tumbling in 3D perspective
function drawIngredient(
  ctx: CanvasRenderingContext2D,
  type: IngredientType,
  p: IngredientParticle,
  scale: number,
  alpha: number
) {
  const s = p.size * scale;
  // 3D tumble foreshortening factor
  const flipY = Math.cos(p.tumbleX);
  const absFlip = Math.max(0.18, Math.abs(flipY));

  ctx.save();
  ctx.rotate(p.rotZ);
  ctx.globalAlpha = alpha;

  switch (type) {
    case 'iris-petal':
    case 'crimson-petal':
    case 'rose-petal': {
      // Sculpted velvety falling petal with curved notch and gentle 3D sheen
      const c1 =
        type === 'iris-petal'
          ? ['#e8b6cc', '#9c3e66']
          : type === 'crimson-petal'
            ? ['#e85866', '#8a1022']
            : ['#df4666', '#6d0e28'];
      const grad = ctx.createLinearGradient(-s, -s * absFlip, s, s * absFlip);
      grad.addColorStop(0, c1[0]);
      grad.addColorStop(1, c1[1]);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.9 * absFlip);
      ctx.bezierCurveTo(s * 0.95, -s * 0.7 * absFlip, s * 0.9, s * 0.65 * absFlip, 0, s * 0.95 * absFlip);
      ctx.bezierCurveTo(-s * 0.9, s * 0.65 * absFlip, -s * 0.95, -s * 0.7 * absFlip, 0, -s * 0.9 * absFlip);
      ctx.fill();
      // Delicate center vein highlight
      ctx.strokeStyle = 'rgba(255, 232, 238, 0.25)';
      ctx.lineWidth = Math.max(0.6, s * 0.05);
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.65 * absFlip);
      ctx.quadraticCurveTo(s * 0.12, 0, 0, s * 0.72 * absFlip);
      ctx.stroke();
      break;
    }

    case 'coffee-cinnamon': {
      if (p.variant === 0) {
        // Roasted Arabica coffee bean with signature curved S-crease
        const grad = ctx.createRadialGradient(-s * 0.2, -s * 0.2 * absFlip, s * 0.08, 0, 0, s);
        grad.addColorStop(0, '#784426');
        grad.addColorStop(0.65, '#422110');
        grad.addColorStop(1, '#220f06');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.ellipse(0, 0, s * 0.86, s * 0.56 * absFlip, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#180903';
        ctx.lineWidth = Math.max(1, s * 0.11);
        ctx.beginPath();
        ctx.moveTo(-s * 0.65, 0);
        ctx.bezierCurveTo(-s * 0.2, -s * 0.18 * absFlip, s * 0.2, s * 0.18 * absFlip, s * 0.65, 0);
        ctx.stroke();
      } else {
        // Rolled cinnamon bark shard
        const grad = ctx.createLinearGradient(-s, -s * 0.2, s, s * 0.2);
        grad.addColorStop(0, '#b86c36');
        grad.addColorStop(0.5, '#7c3f1c');
        grad.addColorStop(1, '#4c230c');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.roundRect(-s * 1.15, -s * 0.22 * absFlip, s * 2.3, s * 0.44 * absFlip, s * 0.12);
        ctx.fill();
        ctx.strokeStyle = 'rgba(252, 214, 168, 0.24)';
        ctx.lineWidth = 0.8;
        ctx.stroke();
      }
      break;
    }

    case 'gold-oud':
    case 'oud-chips': {
      if (type === 'gold-oud' && p.variant === 0) {
        // Shimmering 24k gold ember flake
        const g = ctx.createLinearGradient(-s, -s, s, s);
        g.addColorStop(0, '#ffe8a8');
        g.addColorStop(0.5, '#d69938');
        g.addColorStop(1, '#8c5a14');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(-s * 0.8, -s * 0.2 * absFlip);
        ctx.lineTo(s * 0.2, -s * 0.7 * absFlip);
        ctx.lineTo(s * 0.9, s * 0.15 * absFlip);
        ctx.lineTo(-s * 0.15, s * 0.6 * absFlip);
        ctx.closePath();
        ctx.fill();
      } else {
        // Jagged dark agarwood chip with warm resin glow edge
        ctx.fillStyle = '#3a2216';
        ctx.beginPath();
        ctx.moveTo(-s * 1.0, -s * 0.15 * absFlip);
        ctx.lineTo(-s * 0.2, -s * 0.45 * absFlip);
        ctx.lineTo(s * 1.05, -s * 0.08 * absFlip);
        ctx.lineTo(s * 0.65, s * 0.38 * absFlip);
        ctx.lineTo(-s * 0.6, s * 0.32 * absFlip);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(222, 166, 92, 0.32)';
        ctx.lineWidth = 0.8;
        ctx.stroke();
      }
      break;
    }

    case 'gold-leaf': {
      // Torn luminous 24k gold leaf sheet
      const g = ctx.createLinearGradient(-s, -s * 0.6, s, s * 0.6);
      g.addColorStop(0, '#fff2c2');
      g.addColorStop(0.45, '#e8b954');
      g.addColorStop(1, '#a97322');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(-s * 0.85, -s * 0.45 * absFlip);
      ctx.lineTo(s * 0.4, -s * 0.7 * absFlip);
      ctx.lineTo(s * 0.9, s * 0.1 * absFlip);
      ctx.lineTo(s * 0.15, s * 0.75 * absFlip);
      ctx.lineTo(-s * 0.75, s * 0.35 * absFlip);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'saffron-amber': {
      if (p.variant === 0) {
        // Curved crimson saffron stigma thread
        ctx.strokeStyle = '#ec3828';
        ctx.lineWidth = Math.max(1.2, s * 0.14);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-s * 1.1, -s * 0.2);
        ctx.bezierCurveTo(-s * 0.3, -s * 0.8 * absFlip, s * 0.4, s * 0.7 * absFlip, s * 1.1, -s * 0.1);
        ctx.stroke();
        ctx.strokeStyle = '#ffd27a';
        ctx.lineWidth = Math.max(0.5, s * 0.05);
        ctx.stroke();
      } else {
        // Faceted glowing amber crystal spark
        const g = ctx.createLinearGradient(-s, -s, s, s);
        g.addColorStop(0, '#ffdfa0');
        g.addColorStop(1, '#c84222');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(0, -s * 0.75 * absFlip);
        ctx.lineTo(s * 0.55, 0);
        ctx.lineTo(0, s * 0.75 * absFlip);
        ctx.lineTo(-s * 0.55, 0);
        ctx.closePath();
        ctx.fill();
      }
      break;
    }

    case 'birch-citrus':
    case 'sapphire-zest': {
      if (p.variant === 0) {
        // Crisp curled citrus peel / zest ribbon
        ctx.strokeStyle = type === 'birch-citrus' ? '#e8ca78' : '#7cb8e8';
        ctx.lineWidth = Math.max(1.8, s * 0.22);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(0, 0, s * 0.65 * absFlip, 0, Math.PI * 1.45);
        ctx.stroke();
      } else {
        // Fine flake (smoked birch / silver cedar shaving)
        ctx.fillStyle = type === 'birch-citrus' ? '#cfc0a6' : '#8cb2d9';
        ctx.beginPath();
        ctx.ellipse(0, 0, s * 0.85, s * 0.24 * absFlip, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'lavender-spice': {
      // Lavender floret bud
      ctx.fillStyle = '#8b8ad6';
      ctx.beginPath();
      ctx.ellipse(0, -s * 0.25 * absFlip, s * 0.34, s * 0.58 * absFlip, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#5e5ca8';
      ctx.beginPath();
      ctx.ellipse(0, s * 0.25 * absFlip, s * 0.24, s * 0.42 * absFlip, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'pepper-violet': {
      if (p.variant === 0) {
        // Whole dark black peppercorn sphere with subtle rim highlight
        const g = ctx.createRadialGradient(-s * 0.2, -s * 0.2, s * 0.05, 0, 0, s * 0.52);
        g.addColorStop(0, '#6a564c');
        g.addColorStop(0.55, '#2b1f1c');
        g.addColorStop(1, '#120b09');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, s * 0.48, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Dusky violet leaf teardrop
        ctx.fillStyle = '#6c4d8c';
        ctx.beginPath();
        ctx.moveTo(0, -s * 0.8 * absFlip);
        ctx.quadraticCurveTo(s * 0.72, 0, 0, s * 0.8 * absFlip);
        ctx.quadraticCurveTo(-s * 0.72, 0, 0, -s * 0.8 * absFlip);
        ctx.fill();
      }
      break;
    }

    case 'apple-vanilla': {
      // Pale blush apple blossom petal
      ctx.fillStyle = p.variant === 0 ? '#f6dce4' : '#c8a472';
      ctx.beginPath();
      ctx.ellipse(0, 0, s * 0.65, s * (p.variant === 0 ? 0.46 : 0.16) * absFlip, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'incense-amber': {
      // Golden frankincense resin tear / luminous incense wisp
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, s * 0.75);
      g.addColorStop(0, '#f8d288');
      g.addColorStop(0.6, '#9c6cc2');
      g.addColorStop(1, 'rgba(112, 73, 158, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(0, 0, s * 0.75, s * 0.45 * absFlip, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'pine-juniper': {
      if (p.variant === 0) {
        // Slender forest pine needle
        ctx.strokeStyle = '#89a882';
        ctx.lineWidth = Math.max(1.1, s * 0.12);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-s * 1.1, 0);
        ctx.lineTo(s * 1.1, 0);
        ctx.stroke();
      } else {
        // Dusty slate-blue juniper berry
        const g = ctx.createRadialGradient(-s * 0.15, -s * 0.15, 0, 0, 0, s * 0.42);
        g.addColorStop(0, '#b8c8d8');
        g.addColorStop(1, '#364a62');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, s * 0.38, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'citrus-drops':
    default: {
      // Sparkling backlit crystal citrus droplet
      const g = ctx.createRadialGradient(-s * 0.15, -s * 0.2, 0, 0, 0, s * 0.56);
      g.addColorStop(0, '#e6f6ff');
      g.addColorStop(0.5, '#78c2e4');
      g.addColorStop(1, 'rgba(79, 158, 194, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.56, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
  }

  ctx.restore();
}

export function Ambient3DBackground({
  isNight,
  reducedMotion,
  accentHex = '#b44c6e',
  ingredient,
}: Ambient3DBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const nightRef = useRef(isNight ? 1 : 0);
  const accentRef = useRef<[number, number, number]>(hexToRgb(accentHex));
  const ingredientRef = useRef<IngredientType>(ingredient);
  const mouseRef = useRef({ tx: 0, ty: 0, x: 0, y: 0 });

  useEffect(() => {
    accentRef.current = hexToRgb(accentHex);
  }, [accentHex]);

  useEffect(() => {
    ingredientRef.current = ingredient;
  }, [ingredient]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    // Soft atmospheric glowing depth orbs
    const orbs: GlowOrb[] = Array.from({ length: 12 }, () => ({
      x: (Math.random() - 0.5) * 2.1,
      y: (Math.random() - 0.5) * 1.9,
      z: 0.7 + Math.random() * 1.6,
      vx: (Math.random() - 0.5) * 0.014,
      vy: -0.008 - Math.random() * 0.012,
      radius: 90 + Math.random() * 170,
      alpha: 0.065 + Math.random() * 0.065,
      phase: Math.random() * Math.PI * 2,
    }));

    // 3D tumbling falling ingredients for the active perfume
    const falling: IngredientParticle[] = Array.from({ length: 34 }, (_, idx) => ({
      x: (Math.random() - 0.5) * 2.4,
      y: (Math.random() - 0.5) * 2.4,
      z: 0.45 + Math.random() * 1.85,
      vx: (Math.random() - 0.5) * 0.018,
      vy: 0.075 + Math.random() * 0.095,
      swayAmp: 0.04 + Math.random() * 0.07,
      swayFreq: 0.6 + Math.random() * 0.8,
      rotZ: Math.random() * Math.PI * 2,
      rotZSpeed: (Math.random() - 0.5) * 1.4,
      tumbleX: Math.random() * Math.PI * 2,
      tumbleSpeed: 1.1 + Math.random() * 1.9,
      size: 11 + Math.random() * 13,
      alpha: 0.34 + Math.random() * 0.44,
      variant: idx % 2,
      phase: Math.random() * Math.PI * 2,
    }));

    const onMove = (e: PointerEvent) => {
      mouseRef.current.tx = (e.clientX / Math.max(width, 1) - 0.5) * 2;
      mouseRef.current.ty = (e.clientY / Math.max(height, 1) - 0.5) * 2;
    };
    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', onMove, { passive: true });

    let rafId = 0;
    let last = performance.now();

    const drawFrame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const targetNight = isNight ? 1 : 0;
      nightRef.current += (targetNight - nightRef.current) * Math.min(1, dt * 4.5);
      const n = nightRef.current;

      const m = mouseRef.current;
      m.x += (m.tx - m.x) * Math.min(1, dt * 3.2);
      m.y += (m.ty - m.y) * Math.min(1, dt * 3.2);

      const [ar, ag, ab] = accentRef.current;

      ctx.clearRect(0, 0, width, height);

      // Sweeping 3D depth luminous silk ribbons
      const tSec = now * 0.00034;
      for (let wIdx = 0; wIdx < 2; wIdx++) {
        ctx.beginPath();
        const baseY = height * (wIdx === 0 ? 0.34 : 0.72) + m.y * (wIdx === 0 ? -24 : 26);
        const amp = 52 + wIdx * 20;
        ctx.moveTo(0, baseY);
        for (let x = 0; x <= width; x += 48) {
          const nx = x / Math.max(width, 1);
          const wave =
            Math.sin(nx * Math.PI * 2.1 + tSec * (wIdx === 0 ? 1.5 : -1.2) + wIdx) * amp +
            Math.cos(nx * Math.PI * 1.3 - tSec * 1.0) * (amp * 0.42);
          ctx.lineTo(x, baseY + wave);
        }
        ctx.lineWidth = wIdx === 0 ? 110 : 140;
        const grad = ctx.createLinearGradient(0, 0, width, height);
        const op = n > 0.5 ? 0.055 : 0.036;
        grad.addColorStop(0, `rgba(${ar}, ${ag}, ${ab}, 0)`);
        grad.addColorStop(0.5, `rgba(${n > 0.5 ? Math.min(255, ar + 50) : ar}, ${n > 0.5 ? Math.min(255, ag + 30) : ag}, ${n > 0.5 ? Math.min(255, ab + 30) : ab}, ${op})`);
        grad.addColorStop(1, 'rgba(246, 224, 192, 0)');
        ctx.strokeStyle = grad;
        ctx.lineCap = 'round';
        ctx.stroke();
      }

      const cx = width * 0.5;
      const cy = height * 0.5;
      const spreadX = width * 0.56;
      const spreadY = height * 0.56;

      // Soft volumetric depth bokeh orbs
      for (const o of orbs) {
        if (!reducedMotion) {
          o.x += o.vx * dt;
          o.y += o.vy * dt;
          if (o.x > 1.2) o.x = -1.2;
          if (o.x < -1.2) o.x = 1.2;
          if (o.y < -1.2) o.y = 1.2;
        }
        const invZ = 1 / o.z;
        const sx = cx + o.x * spreadX * invZ - m.x * 36 * invZ;
        const sy = cy + o.y * spreadY * invZ - m.y * 24 * invZ;
        const r = o.radius * invZ;
        const pulse = 0.8 + 0.2 * Math.sin(now * 0.0012 + o.phase);
        const a = o.alpha * pulse;
        const rg = ctx.createRadialGradient(sx, sy, 0, sx, sy, r);
        if (n > 0.5) {
          rg.addColorStop(0, `rgba(${Math.min(255, ar + 95)}, ${Math.min(255, ag + 55)}, ${Math.min(255, ab + 65)}, ${a * 1.15})`);
          rg.addColorStop(0.5, `rgba(176, 62, 108, ${a * 0.45})`);
          rg.addColorStop(1, 'rgba(53, 16, 43, 0)');
        } else {
          rg.addColorStop(0, `rgba(255, 244, 232, ${a * 1.4})`);
          rg.addColorStop(1, `rgba(${ar}, ${ag}, ${ab}, 0)`);
        }
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Render active perfume's 3D falling main ingredients!
      const activeIngredient = ingredientRef.current;
      const tAnim = now * 0.001;
      for (const p of falling) {
        if (!reducedMotion) {
          p.y += p.vy * dt;
          p.x += (p.vx + Math.sin(tAnim * p.swayFreq + p.phase) * p.swayAmp) * dt;
          p.rotZ += p.rotZSpeed * dt;
          p.tumbleX += p.tumbleSpeed * dt;
          if (p.y > 1.25) {
            p.y = -1.25;
            p.x = (Math.random() - 0.5) * 2.2;
          }
          if (p.x > 1.35) p.x = -1.35;
          if (p.x < -1.35) p.x = 1.35;
        }

        const invZ = 1 / p.z;
        const sx = cx + p.x * spreadX * invZ - m.x * 58 * invZ;
        const sy = cy + p.y * spreadY * invZ - m.y * 38 * invZ;
        if (sx < -60 || sx > width + 60 || sy < -60 || sy > height + 60) continue;

        const depthFade = Math.min(1, Math.max(0.28, 1.35 - p.z * 0.45));
        const edgeFade = 1 - Math.max(0, (Math.abs(p.y) - 0.85) / 0.4);
        const alpha = p.alpha * depthFade * Math.max(0, edgeFade);

        ctx.save();
        ctx.translate(sx, sy);
        drawIngredient(ctx, activeIngredient, p, invZ, alpha);
        ctx.restore();
      }

      if (!reducedMotion) {
        rafId = requestAnimationFrame(drawFrame);
      }
    };

    rafId = requestAnimationFrame(drawFrame);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onMove);
    };
  }, [isNight, reducedMotion]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 z-[1] pointer-events-none"
      style={{ opacity: 0.96 }}
    />
  );
}
