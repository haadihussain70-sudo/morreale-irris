import { useEffect, useRef, useImperativeHandle, forwardRef } from 'react';

export interface SprayMistHandle {
  burst: (originX: number, originY: number, dirX: number, rgb: [number, number, number]) => void;
}

interface MistParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  maxRadius: number;
  age: number;
  life: number;
  alpha: number;
  rgb: [number, number, number];
  kind: 'jet' | 'vapor' | 'droplet' | 'flash';
}

export const SprayMistOverlay = forwardRef<SprayMistHandle>(function SprayMistOverlay(_, ref) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<MistParticle[]>([]);
  const rafRef = useRef<number | null>(null);
  const lastRef = useRef(0);

  const runLoop = (now: number) => {
    const canvas = canvasRef.current;
    if (!canvas) {
      rafRef.current = null;
      return;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      rafRef.current = null;
      return;
    }

    const dt = Math.min(0.04, Math.max(0.003, (now - lastRef.current) / 1000));
    lastRef.current = now;

    const w = window.innerWidth;
    const h = window.innerHeight;
    ctx.clearRect(0, 0, w, h);

    const alive: MistParticle[] = [];

    for (const p of particlesRef.current) {
      p.age += dt;
      if (p.age >= p.life) continue;

      const t = p.age / p.life;

      // Realistic high-pressure air drag slows the fast jet down sharply into suspended aerosol mist
      const dragRate =
        p.kind === 'jet' ? 5.6 : p.kind === 'droplet' ? 4.4 : p.kind === 'vapor' ? 3.2 : 1.0;
      const drag = Math.exp(-dt * dragRate);
      p.vx *= drag;
      p.vy *= drag;

      // Subtle turbulent air drift
      if (p.kind === 'vapor') {
        p.vy -= dt * 22;
        p.vx += (Math.random() - 0.5) * 14 * dt;
      } else if (p.kind === 'droplet') {
        p.vy += dt * 36;
      }

      p.x += p.vx * dt;
      p.y += p.vy * dt;

      const [r, g, b] = p.rgb;

      if (p.kind === 'flash') {
        // Instantaneous crisp atomiser orifice flash
        const fade = Math.pow(1 - t, 2.2);
        const curR = p.radius + (p.maxRadius - p.radius) * Math.pow(t, 0.45);
        const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, curR);
        grad.addColorStop(0, `rgba(255, 255, 255, ${p.alpha * fade})`);
        grad.addColorStop(0.35, `rgba(${r}, ${g}, ${b}, ${p.alpha * fade * 0.65})`);
        grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(p.x, p.y, curR, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'jet') {
        // Razor-sharp fast mist streak from nozzle
        const fade = Math.pow(1 - t, 1.8);
        const len = Math.max(8, Math.hypot(p.vx, p.vy) * 0.042);
        const ang = Math.atan2(p.vy, p.vx);
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(ang);
        const lg = ctx.createLinearGradient(-len, 0, 2, 0);
        lg.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0)`);
        lg.addColorStop(0.7, `rgba(255, 248, 242, ${p.alpha * fade * 0.8})`);
        lg.addColorStop(1, `rgba(255, 255, 255, ${p.alpha * fade})`);
        ctx.strokeStyle = lg;
        ctx.lineWidth = p.radius * (1 - t * 0.4);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-len, 0);
        ctx.lineTo(2, 0);
        ctx.stroke();
        ctx.restore();
      } else if (p.kind === 'vapor') {
        // Backlit volumetric plume puff
        const fade = Math.sin(Math.min(1, t) * Math.PI) * Math.pow(1 - t, 0.7);
        const a = Math.max(0, p.alpha * fade);
        const curR = p.radius + (p.maxRadius - p.radius) * Math.pow(t, 0.5);
        const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, curR);
        grad.addColorStop(0, `rgba(255, 252, 248, ${a * 0.95})`);
        grad.addColorStop(0.42, `rgba(${r}, ${g}, ${b}, ${a * 0.55})`);
        grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(p.x, p.y, curR, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Sparkling suspended micro-droplet illuminated on dark velvet plum background
        const fade = Math.pow(1 - t, 1.25);
        const a = Math.max(0, p.alpha * fade);
        ctx.fillStyle = `rgba(255, 252, 246, ${a})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius * (1 - t * 0.25), 0, Math.PI * 2);
        ctx.fill();
      }

      alive.push(p);
    }

    particlesRef.current = alive;
    if (alive.length > 0) {
      rafRef.current = requestAnimationFrame(runLoop);
    } else {
      ctx.clearRect(0, 0, w, h);
      rafRef.current = null;
    }
  };

  useImperativeHandle(ref, () => ({
    burst(originX, originY, dirX, rgb) {
      const sign = dirX >= 0 ? 1 : -1;

      // 1. Crisp pressurised nozzle flash
      particlesRef.current.push({
        x: originX,
        y: originY,
        vx: sign * 35,
        vy: -8,
        radius: 6,
        maxRadius: 42,
        age: 0,
        life: 0.16,
        alpha: 0.85,
        rgb,
        kind: 'flash',
      });

      // 2. High-velocity tight atomiser jet streaks (super fast burst!)
      for (let i = 0; i < 32; i++) {
        const coneSpread = (Math.random() - 0.5) * 0.42 - 0.12;
        const speed = 640 + Math.random() * 580;
        particlesRef.current.push({
          x: originX,
          y: originY,
          vx: Math.cos(coneSpread) * speed * sign,
          vy: Math.sin(coneSpread) * speed - 18,
          radius: 1.0 + Math.random() * 1.6,
          maxRadius: 2,
          age: 0,
          life: 0.16 + Math.random() * 0.16,
          alpha: 0.72 + Math.random() * 0.25,
          rgb,
          kind: 'jet',
        });
      }

      // 3. Expanding fast backlit mist plume clouds
      for (let i = 0; i < 42; i++) {
        const coneSpread = (Math.random() - 0.5) * 0.56 - 0.12;
        const speed = 260 + Math.random() * 520;
        particlesRef.current.push({
          x: originX + sign * (4 + Math.random() * 12),
          y: originY + (Math.random() - 0.5) * 6,
          vx: Math.cos(coneSpread) * speed * sign,
          vy: Math.sin(coneSpread) * speed - 22,
          radius: 6 + Math.random() * 14,
          maxRadius: 44 + Math.random() * 76,
          age: 0,
          life: 0.52 + Math.random() * 0.58,
          alpha: 0.24 + Math.random() * 0.22,
          rgb,
          kind: 'vapor',
        });
      }

      // 4. 105 crisp sparkling micro-aerosol droplets hanging in dark velvet light
      for (let i = 0; i < 105; i++) {
        const coneSpread = (Math.random() - 0.5) * 0.62 - 0.1;
        const speed = 280 + Math.random() * 760;
        particlesRef.current.push({
          x: originX + sign * (Math.random() * 10),
          y: originY + (Math.random() - 0.5) * 4,
          vx: Math.cos(coneSpread) * speed * sign,
          vy: Math.sin(coneSpread) * speed - 16,
          radius: 0.75 + Math.random() * 1.85,
          maxRadius: 2,
          age: 0,
          life: 0.42 + Math.random() * 0.65,
          alpha: 0.62 + Math.random() * 0.35,
          rgb,
          kind: 'droplet',
        });
      }

      if (rafRef.current === null) {
        lastRef.current = performance.now();
        rafRef.current = requestAnimationFrame(runLoop);
      }
    },
  }));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(window.innerWidth * dpr);
      canvas.height = Math.round(window.innerHeight * dpr);
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      const ctx = canvas.getContext('2d');
      ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);
    return () => {
      window.removeEventListener('resize', resize);
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 z-[6] pointer-events-none"
    />
  );
});
