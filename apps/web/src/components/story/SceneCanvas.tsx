'use client';

import { useEffect, useRef } from 'react';

export type SceneVariant = 'knowledge' | 'connection' | 'trust' | 'ecosystem';

type Props = { variant: SceneVariant; active: boolean; className?: string };

const BLUE = [79, 143, 247] as const;
const CYAN = [56, 199, 230] as const;
const rgba = (c: readonly number[], a: number) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

/** Seeded pseudo-random so every visit draws the same composition. */
function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/**
 * Drawn stand-in for a scene video: light, brand-coloured, runs only while its scene is
 * active and on screen, and draws a single still frame when the visitor prefers less motion.
 */
export function SceneCanvas({ variant, active, className }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const rand = rng(variant.length * 7919);
    let w = 0;
    let h = 0;
    let raf = 0;
    let visible = true;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    // Scene state
    const nodes = Array.from({ length: variant === 'connection' ? 46 : 30 }, () => ({
      x: rand(),
      y: rand(),
      vx: (rand() - 0.5) * 0.00035,
      vy: (rand() - 0.5) * 0.00035,
      r: 1.2 + rand() * 2.2,
    }));
    const lines = Array.from({ length: 14 }, (_, i) => ({
      indent: Math.floor(rand() * 4),
      len: 0.25 + rand() * 0.5,
      delay: i * 0.55,
      hue: rand() > 0.7 ? CYAN : BLUE,
    }));
    const branches = Array.from({ length: 22 }, (_, i) => {
      const a = (i / 22) * Math.PI * 2 + rand() * 0.4;
      const d = 0.18 + rand() * 0.26;
      return { a, d, born: i * 0.35, kids: Math.floor(rand() * 3) };
    });

    const draw = (t: number) => {
      ctx.clearRect(0, 0, w, h);
      const cx = w / 2;
      const cy = h / 2;
      const m = Math.min(w, h);

      if (variant === 'knowledge') {
        // Code-like lines typing in, one after another, then resetting.
        const cycle = 9;
        const time = (t / 1000) % cycle;
        const lh = Math.max(16, h / 18);
        const x0 = w * 0.14;
        lines.forEach((l, i) => {
          const y = h * 0.16 + i * lh;
          if (y > h * 0.9) return;
          const p = Math.min(1, Math.max(0, (time - l.delay * 0.55) / 0.8));
          const len = (w * 0.7 - l.indent * 22) * l.len * p;
          ctx.fillStyle = rgba(l.hue, 0.18 + 0.5 * p);
          ctx.beginPath();
          ctx.roundRect(x0 + l.indent * 22, y, Math.max(0, len), lh * 0.38, lh * 0.19);
          ctx.fill();
          if (p > 0 && p < 1) {
            ctx.fillStyle = rgba(CYAN, 0.9);
            ctx.fillRect(x0 + l.indent * 22 + len + 4, y - 2, 2, lh * 0.38 + 4);
          }
        });
        ctx.fillStyle = rgba(BLUE, 0.08);
        for (let i = 0; i < 14; i++) ctx.fillRect(x0 - 28, h * 0.16 + i * lh, 12, lh * 0.38);
      }

      if (variant === 'connection') {
        nodes.forEach((n) => {
          n.x += n.vx * 16;
          n.y += n.vy * 16;
          if (n.x < 0 || n.x > 1) n.vx *= -1;
          if (n.y < 0 || n.y > 1) n.vy *= -1;
        });
        for (let i = 0; i < nodes.length; i++) {
          for (let j = i + 1; j < nodes.length; j++) {
            const a = nodes[i]!;
            const b = nodes[j]!;
            const dx = (a.x - b.x) * w;
            const dy = (a.y - b.y) * h;
            const d = Math.hypot(dx, dy);
            const max = m * 0.24;
            if (d < max) {
              ctx.strokeStyle = rgba(BLUE, 0.5 * (1 - d / max));
              ctx.lineWidth = 1;
              ctx.beginPath();
              ctx.moveTo(a.x * w, a.y * h);
              ctx.lineTo(b.x * w, b.y * h);
              ctx.stroke();
            }
          }
        }
        nodes.forEach((n, i) => {
          ctx.fillStyle = i % 7 === 0 ? rgba(CYAN, 0.95) : rgba([226, 234, 248], 0.85);
          ctx.beginPath();
          ctx.arc(n.x * w, n.y * h, n.r, 0, Math.PI * 2);
          ctx.fill();
        });
      }

      if (variant === 'trust') {
        const time = t / 1000;
        for (let k = 0; k < 5; k++) {
          const p = (((time * 0.22 + k / 5) % 1) + 1) % 1;
          ctx.strokeStyle = rgba(BLUE, 0.55 * (1 - p));
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(cx, cy, m * (0.08 + p * 0.42), 0, Math.PI * 2);
          ctx.stroke();
        }
        for (let k = 0; k < 3; k++) {
          const r = m * (0.16 + k * 0.1);
          ctx.strokeStyle = rgba([226, 234, 248], 0.08);
          ctx.beginPath();
          ctx.arc(cx, cy, r, 0, Math.PI * 2);
          ctx.stroke();
          for (let d = 0; d < 3 + k; d++) {
            const a = time * (0.35 - k * 0.08) + (d / (3 + k)) * Math.PI * 2;
            ctx.fillStyle = d === 0 ? rgba(CYAN, 0.95) : rgba([226, 234, 248], 0.8);
            ctx.beginPath();
            ctx.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 3, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, m * 0.1);
        g.addColorStop(0, rgba(BLUE, 0.9));
        g.addColorStop(1, rgba(BLUE, 0));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx, cy, m * 0.1, 0, Math.PI * 2);
        ctx.fill();
      }

      if (variant === 'ecosystem') {
        const cycle = 11;
        const time = (t / 1000) % cycle;
        ctx.fillStyle = rgba(BLUE, 0.95);
        ctx.beginPath();
        ctx.arc(cx, cy, 6, 0, Math.PI * 2);
        ctx.fill();
        branches.forEach((b) => {
          const p = Math.min(1, Math.max(0, (time - b.born) / 1.2));
          if (p <= 0) return;
          const x = cx + Math.cos(b.a) * m * b.d * p;
          const y = cy + Math.sin(b.a) * m * b.d * p;
          ctx.strokeStyle = rgba(BLUE, 0.35);
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(x, y);
          ctx.stroke();
          for (let k = 0; k < b.kids; k++) {
            const q = Math.min(1, Math.max(0, (time - b.born - 1 - k * 0.3) / 1));
            if (q <= 0) continue;
            const a = b.a + (k - 1) * 0.5;
            const x2 = x + Math.cos(a) * m * 0.1 * q;
            const y2 = y + Math.sin(a) * m * 0.1 * q;
            ctx.strokeStyle = rgba(CYAN, 0.3);
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(x2, y2);
            ctx.stroke();
            ctx.fillStyle = rgba([226, 234, 248], 0.75 * q);
            ctx.beginPath();
            ctx.arc(x2, y2, 2, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.fillStyle = rgba(CYAN, 0.9 * p);
          ctx.beginPath();
          ctx.arc(x, y, 3.2, 0, Math.PI * 2);
          ctx.fill();
        });
      }
    };

    const loop = (t: number) => {
      draw(t);
      raf = requestAnimationFrame(loop);
    };
    const io = new IntersectionObserver(([entry]) => {
      visible = !!entry?.isIntersecting;
      cancelAnimationFrame(raf);
      if (visible && active && !reduce) raf = requestAnimationFrame(loop);
    });
    io.observe(canvas);
    const ro = new ResizeObserver(() => {
      resize();
      draw(reduce ? 6000 : performance.now());
    });
    ro.observe(canvas);

    if (reduce || !active) draw(6000);
    else raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
    };
  }, [variant, active]);

  return <canvas ref={ref} aria-hidden="true" className={className} />;
}
