'use client';

import { useEffect, useRef } from 'react';

/** Distance between strings and the reach of a pluck, CSS px. */
const GAP = 6;
const REACH = 150;

interface Pluck {
  x: number;
  size: number;
  at: number;
}

/**
 * The name drawn with horizontal strings. Crossing one with the pointer or a finger plucks it:
 * it vibrates around that point and settles within a second. Nothing moves otherwise, and with
 * reduced motion it is a still drawing. Decorative.
 */
export function StringWordmark({ text }: { text: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)');
    let width = 0;
    let height = 0;
    let strings: { y: number; runs: [number, number][]; pluck: Pluck | null }[] = [];
    let raf = 0;

    const draw = (now: number) => {
      const style = getComputedStyle(canvas);
      ctx.clearRect(0, 0, width, height);
      ctx.strokeStyle = style.color;
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      let moving = false;
      for (const s of strings) {
        const age = s.pluck ? (now - s.pluck.at) / 1000 : 0;
        if (s.pluck && age > 1.4) s.pluck = null;
        const swing = s.pluck ? s.pluck.size * Math.exp(-age * 4) * Math.cos(age * 42) : 0;
        if (s.pluck) moving = true;
        ctx.beginPath();
        for (const [from, to] of s.runs) {
          ctx.moveTo(from, s.y);
          if (!s.pluck || to < s.pluck.x - REACH || from > s.pluck.x + REACH) ctx.lineTo(to, s.y);
          else
            for (let x = from; ; x = Math.min(to, x + 6)) {
              const d = Math.min(1, Math.abs(x - s.pluck.x) / REACH);
              const y = s.y + (swing * (1 + Math.cos(d * Math.PI))) / 2;
              if (x === from) ctx.moveTo(x, y);
              else ctx.lineTo(x, y);
              if (x >= to) break;
            }
        }
        ctx.stroke();
      }
      raf = moving ? requestAnimationFrame(draw) : 0;
    };

    /** Finds where each string runs through the letters. */
    const build = () => {
      width = canvas.clientWidth;
      if (!width) return;
      const font = getComputedStyle(canvas).fontFamily;
      const mask = document.createElement('canvas');
      const m = mask.getContext('2d', { willReadFrequently: true });
      if (!m) return;
      const face = (size: number) => `700 ${size}px ${font}`;
      m.font = face(100);
      const size = (width / m.measureText(text).width) * 100 * 0.98;
      height = Math.round(size * 1.12);
      mask.width = width;
      mask.height = height;
      m.font = face(size);
      m.fillText(text, width * 0.01, size * 0.86);
      const pixels = m.getImageData(0, 0, width, height).data;
      strings = [];
      const gap = width < 700 ? 4 : GAP;
      for (let y = gap; y < height - 1; y += gap) {
        const runs: [number, number][] = [];
        let from = -1;
        for (let x = 0; x <= width; x++) {
          const on = x < width && pixels[(y * width + x) * 4 + 3]! > 127;
          if (on && from < 0) from = x;
          if (!on && from >= 0) {
            if (x - from > 1) runs.push([from, x - 1]);
            from = -1;
          }
        }
        if (runs.length) strings.push({ y, runs, pluck: null });
      }
      const ratio = Math.min(2, window.devicePixelRatio);
      canvas.style.height = `${height}px`;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      cancelAnimationFrame(raf);
      draw(performance.now());
    };

    let before: number | null = null;
    const onMove = (e: PointerEvent) => {
      if (still.matches) return;
      const box = canvas.getBoundingClientRect();
      const y = e.clientY - box.top;
      const last = before ?? y;
      before = y;
      const [top, bottom] = [Math.min(last, y) - 1, Math.max(last, y) + 1];
      const down = y >= last ? 1 : -1;
      for (const s of strings)
        if (s.y >= top && s.y <= bottom)
          s.pluck = {
            x: e.clientX - box.left,
            size: down * Math.min(16, 7 + Math.abs(y - last) * 0.4),
            at: performance.now(),
          };
      if (!raf) raf = requestAnimationFrame(draw);
    };
    const onLeave = () => {
      before = null;
    };

    const size = new ResizeObserver(() => {
      if (canvas.clientWidth !== width) build();
    });
    size.observe(canvas);
    // Colours follow the theme switch.
    const theme = new MutationObserver(() => {
      if (!raf) raf = requestAnimationFrame(draw);
    });
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    void document.fonts.ready.then(build);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerdown', onMove);
    canvas.addEventListener('pointerleave', onLeave);
    return () => {
      cancelAnimationFrame(raf);
      size.disconnect();
      theme.disconnect();
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerdown', onMove);
      canvas.removeEventListener('pointerleave', onLeave);
    };
  }, [text]);

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className="block aspect-[9/1] w-full touch-pan-y text-fg-subtle"
    />
  );
}
