import React, { useEffect, useRef } from 'react';

interface Snowflake {
  x: number;
  y: number;
  radius: number;
  speedY: number;
  speedX: number;
  opacity: number;
  swayAmp: number;
  swayFreq: number;
  phase: number;
  glow: boolean;
}

export const Snowfall: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mediaQuery.matches) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const createFlake = (randomY: boolean): Snowflake => {
      const depth = Math.random(); // 0 = far, 1 = close
      const radius = 0.8 + depth * 2.9;
      return {
        x: Math.random() * width,
        y: randomY ? Math.random() * height : -12 - Math.random() * 40,
        radius,
        speedY: 0.35 + depth * 1.15,
        speedX: (Math.random() - 0.5) * 0.28,
        opacity: 0.22 + depth * 0.62,
        swayAmp: 0.25 + Math.random() * 0.75,
        swayFreq: 0.0005 + Math.random() * 0.0011,
        phase: Math.random() * Math.PI * 2,
        glow: depth > 0.68,
      };
    };

    const getTargetCount = (w: number) => (w < 640 ? 46 : w < 1024 ? 68 : 96);

    let flakes: Snowflake[] = Array.from({ length: getTargetCount(width) }, () =>
      createFlake(true)
    );

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const target = getTargetCount(width);
      if (flakes.length < target) {
        flakes = [
          ...flakes,
          ...Array.from({ length: target - flakes.length }, () => createFlake(true)),
        ];
      } else if (flakes.length > target) {
        flakes = flakes.slice(0, target);
      }
    };

    resize();
    window.addEventListener('resize', resize, { passive: true });

    let lastTime = performance.now();

    const draw = (now: number) => {
      const dt = Math.min((now - lastTime) / 16.667, 2.2);
      lastTime = now;

      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < flakes.length; i += 1) {
        const f = flakes[i];
        const sway = Math.sin(now * f.swayFreq + f.phase) * f.swayAmp;
        f.x += (f.speedX + sway * 0.45) * dt;
        f.y += f.speedY * dt;

        if (f.y > height + 16) {
          f.y = -12;
          f.x = Math.random() * width;
        }
        if (f.x > width + 16) f.x = -14;
        if (f.x < -16) f.x = width + 14;

        if (f.glow) {
          const grad = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.radius * 2.6);
          grad.addColorStop(0, `rgba(240, 249, 255, ${f.opacity})`);
          grad.addColorStop(0.45, `rgba(186, 230, 253, ${f.opacity * 0.45})`);
          grad.addColorStop(1, 'rgba(125, 211, 252, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.radius * 2.6, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = `rgba(224, 242, 254, ${f.opacity})`;
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      rafId = window.requestAnimationFrame(draw);
    };

    rafId = window.requestAnimationFrame(draw);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0"
    />
  );
};
