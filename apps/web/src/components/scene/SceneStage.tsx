'use client';

import { useEffect, useRef } from 'react';
import { cn } from '@/lib/cn';
import { usePrefersReducedMotion } from '@/lib/use-reduced-motion';
import type { MarkScene } from './mark-scene';

/**
 * Wraps the home page and draws the 3D community mark behind it (see mark-scene.ts). three.js
 * loads after the page is interactive; until then, and for visitors without WebGL or with
 * reduced motion, the flat logo inside each `.scene-still` shows instead.
 */
export function SceneStage({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const reduceMotion = usePrefersReducedMotion();

  useEffect(() => {
    const el = root.current;
    const target = canvas.current;
    if (!el || !target || reduceMotion) return;
    let scene: MarkScene | undefined;
    let cancelled = false;
    void import('./mark-scene')
      .then(({ createMarkScene }) => {
        if (cancelled) return;
        scene = createMarkScene(target, el, () => {
          el.dataset.sceneOn = 'true';
        });
      })
      .catch(() => {
        // No WebGL: the still logo stays.
      });
    return () => {
      cancelled = true;
      scene?.dispose();
      delete el.dataset.sceneOn;
    };
  }, [reduceMotion]);

  return (
    <div ref={root} className={cn('group/scene relative isolate', className)}>
      <canvas
        key={reduceMotion ? 'still' : 'live'}
        ref={canvas}
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 -z-10 h-lvh w-full"
      />
      {children}
    </div>
  );
}
