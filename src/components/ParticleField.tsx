import { useEffect, useRef } from 'react';

const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));
const AREA_PER_PARTICLE = 1050;
const MAX_PARTICLES = 1100;
const REACH = 170;
const COLORS = ['--color-received', '--color-stock', '--color-issued'];

interface Particle {
  homeX: number;
  homeY: number;
  x: number;
  y: number;
  speedX: number;
  speedY: number;
  size: number;
  angle: number;
  isRing: boolean;
  color: number;
  alpha: number;
}

type Clearing = 'center' | 'left';

const ramp = (value: number, from: number, to: number) =>
  Math.min(1, Math.max(0, (value - from) / (to - from)));

function createParticles(width: number, height: number, clearing: Clearing): Particle[] {
  const visibility = (x: number, y: number) =>
    clearing === 'center'
      ? ramp(Math.hypot((x / width - 0.5) / 0.37, (y / height - 0.5) / 0.45), 0.92, 1.35)
      : ramp(x / width, 0.36, 0.88);
  const count = Math.min(MAX_PARTICLES, Math.round((width * height) / AREA_PER_PARTICLE));
  return Array.from({ length: count }, (_, index) => {
    const angle = index * GOLDEN_ANGLE;
    const distance = 1.12 * Math.sqrt((index + 0.5) / count);
    const wobble = 1 + 0.07 * Math.sin(index * 12.9);
    const homeX = width / 2 + Math.cos(angle) * distance * wobble * width * 0.56;
    const homeY = height / 2 + Math.sin(angle) * distance * wobble * height * 0.62;
    return {
      homeX,
      homeY,
      x: width / 2 + (homeX - width / 2) * 0.25,
      y: height / 2 + (homeY - height / 2) * 0.25,
      speedX: 0,
      speedY: 0,
      size: 1.05 + ((index * 7) % 5) * 0.32,
      angle: Math.atan2(homeY - height / 2, homeX - width / 2),
      isRing: index % 7 === 0,
      color: index % 10 === 3 ? 1 : index % 10 === 7 ? 2 : 0,
      alpha: (0.35 + ((index * 3) % 7) * 0.09) * visibility(homeX, homeY),
    };
  });
}

interface ParticleFieldProps {
  clearing: Clearing;
  className?: string;
}

export function ParticleField({ clearing, className = '' }: ParticleFieldProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return;

    const controller = new AbortController();
    const { signal } = controller;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let particles: Particle[] = [];
    let palette: string[] = [];
    let pointer: { x: number; y: number } | undefined;
    let frame = 0;

    const readPalette = () => {
      const probe = document.createElement('span');
      canvas.after(probe);
      palette = COLORS.map((name) => {
        probe.style.color = `var(${name})`;
        return getComputedStyle(probe).color;
      });
      probe.remove();
    };

    const draw = () => {
      const { clientWidth: width, clientHeight: height } = canvas;
      context.clearRect(0, 0, width, height);
      context.lineCap = 'round';
      for (const particle of particles) {
        if (particle.alpha === 0) continue;
        context.globalAlpha = particle.alpha;
        context.strokeStyle = palette[particle.color] ?? '#2563eb';
        context.lineWidth = particle.size * (particle.isRing ? 0.7 : 0.95);
        context.beginPath();
        if (particle.isRing) {
          context.arc(particle.x, particle.y, particle.size * 1.9, 0, Math.PI * 2);
        } else {
          const reachX = Math.cos(particle.angle) * particle.size * 1.3;
          const reachY = Math.sin(particle.angle) * particle.size * 1.3;
          context.moveTo(particle.x - reachX, particle.y - reachY);
          context.lineTo(particle.x + reachX, particle.y + reachY);
        }
        context.stroke();
      }
      context.globalAlpha = 1;
    };

    const step = () => {
      let energy = 0;
      for (const particle of particles) {
        particle.speedX += (particle.homeX - particle.x) * 0.011;
        particle.speedY += (particle.homeY - particle.y) * 0.011;
        if (pointer) {
          const awayX = particle.x - pointer.x;
          const awayY = particle.y - pointer.y;
          const distance = Math.hypot(awayX, awayY) || 1;
          if (distance < REACH) {
            const push = (1 - distance / REACH) * 1.5;
            particle.speedX += (awayX / distance) * push;
            particle.speedY += (awayY / distance) * push;
          }
        }
        particle.speedX *= 0.88;
        particle.speedY *= 0.88;
        particle.x += particle.speedX;
        particle.y += particle.speedY;
        energy = Math.max(energy, Math.abs(particle.speedX), Math.abs(particle.speedY));
      }
      draw();
      frame = energy > 0.02 ? requestAnimationFrame(step) : 0;
    };

    const wake = () => {
      if (!still && !frame) frame = requestAnimationFrame(step);
    };

    const resize = () => {
      const { clientWidth: width, clientHeight: height } = canvas;
      const scale = Math.min(window.devicePixelRatio, 2);
      canvas.width = width * scale;
      canvas.height = height * scale;
      context.setTransform(scale, 0, 0, scale, 0, 0);
      const isFirst = particles.length === 0;
      particles = createParticles(width, height, clearing);
      if (still || !isFirst) {
        for (const particle of particles) {
          particle.x = particle.homeX;
          particle.y = particle.homeY;
        }
      }
      draw();
      wake();
    };

    readPalette();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    window.addEventListener(
      'pointermove',
      (event) => {
        if (event.pointerType !== 'mouse') return;
        const box = canvas.getBoundingClientRect();
        const isNear = event.clientY < box.bottom + REACH;
        pointer = isNear ? { x: event.clientX - box.left, y: event.clientY - box.top } : undefined;
        if (isNear) wake();
      },
      { signal, passive: true },
    );
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener(
      'change',
      () => {
        readPalette();
        draw();
      },
      { signal },
    );

    return () => {
      controller.abort();
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [clearing]);

  return (
    <canvas ref={canvasRef} aria-hidden="true" className={`pointer-events-none ${className}`} />
  );
}
