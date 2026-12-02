import { useEffect, useRef } from 'react';

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

interface FloatingCube {
  x: number;
  y: number;
  z: number;
  size: number;
  rx: number;
  ry: number;
  rz: number;
  vrx: number;
  vry: number;
  vy: number;
  vx: number;
  alpha: number;
  ember: boolean;
}

interface FloatingParticle {
  x: number;
  y: number;
  z: number;
  vy: number;
  radius: number;
  alpha: number;
  ember: boolean;
}

const CUBE_VERTICES: Vec3[] = [
  { x: -1, y: -1, z: -1 },
  { x: 1, y: -1, z: -1 },
  { x: 1, y: 1, z: -1 },
  { x: -1, y: 1, z: -1 },
  { x: -1, y: -1, z: 1 },
  { x: 1, y: -1, z: 1 },
  { x: 1, y: 1, z: 1 },
  { x: -1, y: 1, z: 1 },
];

const CUBE_EDGES: Array<[number, number]> = [
  [0, 1], [1, 2], [2, 3], [3, 0],
  [4, 5], [5, 6], [6, 7], [7, 4],
  [0, 4], [1, 5], [2, 6], [3, 7],
];

function rotatePoint(p: Vec3, rx: number, ry: number, rz: number): Vec3 {
  // X rotation
  const cy = Math.cos(rx);
  const sy = Math.sin(rx);
  const y1 = p.y * cy - p.z * sy;
  const z1 = p.y * sy + p.z * cy;

  // Y rotation
  const cx = Math.cos(ry);
  const sx = Math.sin(ry);
  const x2 = p.x * cx + z1 * sx;
  const z2 = -p.x * sx + z1 * cx;

  // Z rotation
  const cz = Math.cos(rz);
  const sz = Math.sin(rz);
  const x3 = x2 * cz - y1 * sz;
  const y3 = x2 * sz + y1 * cz;

  return { x: x3, y: y3, z: z2 };
}

export function SpatialBackdrop() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const cubes: FloatingCube[] = Array.from({ length: 10 }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      z: 0.5 + Math.random() * 0.9,
      size: 14 + Math.random() * 20,
      rx: Math.random() * Math.PI * 2,
      ry: Math.random() * Math.PI * 2,
      rz: Math.random() * Math.PI * 2,
      vrx: (Math.random() - 0.5) * 0.005,
      vry: (Math.random() - 0.5) * 0.006,
      vy: -0.12 - Math.random() * 0.18,
      vx: (Math.random() - 0.5) * 0.12,
      alpha: 0.12 + Math.random() * 0.16,
      ember: i % 2 === 0,
    }));

    const particles: FloatingParticle[] = Array.from({ length: 42 }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      z: 0.4 + Math.random() * 1.1,
      vy: -0.15 - Math.random() * 0.25,
      radius: 0.9 + Math.random() * 1.5,
      alpha: 0.18 + Math.random() * 0.3,
      ember: i % 3 === 0,
    }));

    let animId = 0;

    const drawFrame = () => {
      ctx.clearRect(0, 0, width, height);

      // Draw drifting 3D depth particles
      for (const p of particles) {
        if (!prefersReducedMotion) {
          p.y += p.vy * p.z;
          if (p.y < -12) {
            p.y = height + 12;
            p.x = Math.random() * width;
          }
        }
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius * p.z, 0, Math.PI * 2);
        ctx.fillStyle = p.ember
          ? `rgba(249, 115, 22, ${p.alpha})`
          : `rgba(161, 161, 170, ${p.alpha * 0.7})`;
        ctx.fill();
      }

      // Draw floating 3D wireframe cubes
      const focal = 280;
      for (const c of cubes) {
        if (!prefersReducedMotion) {
          c.rx += c.vrx;
          c.ry += c.vry;
          c.y += c.vy;
          c.x += c.vx;
          if (c.y < -60) {
            c.y = height + 60;
            c.x = Math.random() * width;
          }
          if (c.x < -60) c.x = width + 60;
          if (c.x > width + 60) c.x = -60;
        }

        const projected = CUBE_VERTICES.map((v) => {
          const r = rotatePoint(v, c.rx, c.ry, c.rz);
          const scale = focal / (focal + r.z * c.size + 80);
          return {
            px: c.x + r.x * c.size * c.z * scale,
            py: c.y + r.y * c.size * c.z * scale,
          };
        });

        ctx.beginPath();
        for (const [a, b] of CUBE_EDGES) {
          ctx.moveTo(projected[a].px, projected[a].py);
          ctx.lineTo(projected[b].px, projected[b].py);
        }
        ctx.strokeStyle = c.ember
          ? `rgba(249, 115, 22, ${c.alpha})`
          : `rgba(161, 161, 170, ${c.alpha * 0.75})`;
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      if (!prefersReducedMotion) {
        animId = window.requestAnimationFrame(drawFrame);
      }
    };

    drawFrame();
    window.addEventListener('resize', resize);

    return () => {
      window.removeEventListener('resize', resize);
      if (animId) window.cancelAnimationFrame(animId);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      {/* Top Ambient Ember Radial Glow */}
      <div className="absolute inset-x-0 top-0 h-[560px] bg-[radial-gradient(ellipse_65%_55%_at_50%_0%,rgba(249,115,22,0.18),rgba(245,158,11,0.06)_45%,transparent_75%)]" />

      {/* 3D Floating Wireframe Cubes & Depth Particles Canvas */}
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />

      {/* Animated 3D Perspective Cyber-Grid Floor Receding into Horizon */}
      <div className="cyber-grid-stage absolute inset-x-0 bottom-0 h-[52vh] [mask-image:linear-gradient(to_bottom,transparent_0%,rgba(0,0,0,0.6)_42%,rgba(0,0,0,0.95)_100%)]">
        <div className="cyber-grid-plane" />
        {/* Horizon Ember Glow Line */}
        <div className="absolute inset-x-0 top-[28%] h-px bg-gradient-to-r from-transparent via-orange-500/45 to-transparent blur-[1px]" />
      </div>
    </div>
  );
}
