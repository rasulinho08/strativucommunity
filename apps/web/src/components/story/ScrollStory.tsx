'use client';

import type { StoryScene } from '@strativu/shared';
import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/cn';
import { SceneCanvas, type SceneVariant } from './SceneCanvas';

export type StoryStep = { key: SceneVariant; eyebrow: string; title: string; body: string };

type Props = { steps: StoryStep[]; scenes: StoryScene[]; label: string };

function SceneMedia({
  step,
  scene,
  active,
}: {
  step: StoryStep;
  scene?: StoryScene;
  active: boolean;
}) {
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = video.current;
    if (!v) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (active && !reduce) void v.play().catch(() => undefined);
    else v.pause();
  }, [active]);

  if (scene?.videoUrl) {
    return (
      <video
        ref={video}
        src={scene.videoUrl}
        poster={scene.posterUrl || undefined}
        muted
        loop
        playsInline
        preload={active ? 'auto' : 'none'}
        aria-hidden="true"
        className="absolute inset-0 h-full w-full object-cover"
      />
    );
  }
  return (
    <SceneCanvas variant={step.key} active={active} className="absolute inset-0 h-full w-full" />
  );
}

/**
 * Knowledge → Connection → Trust → Ecosystem told while scrolling: the text column scrolls,
 * the media frame stays put and cross-fades to the active scene (video from Admin → Site, or
 * a drawn animation). On phones each step carries its own media; nothing is pinned.
 */
export function ScrollStory({ steps, scenes, label }: Props) {
  const [active, setActive] = useState(0);
  const refs = useRef<(HTMLElement | null)[]>([]);

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.index));
        }
      },
      { rootMargin: '-45% 0px -45% 0px' },
    );
    refs.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, []);

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-16">
      <ol aria-label={label} className="flex flex-col">
        {steps.map((step, i) => (
          <li
            key={step.key}
            ref={(el) => {
              refs.current[i] = el;
            }}
            data-index={i}
            className="flex flex-col justify-center gap-5 py-10 lg:min-h-[78vh] lg:py-0"
          >
            <div className="relative aspect-[16/10] overflow-hidden rounded-[1.25rem] border border-night-line bg-night-2 lg:hidden">
              <SceneMedia step={step} scene={scenes[i]} active={active === i} />
            </div>
            <div
              className={cn(
                'flex flex-col gap-4 transition-opacity duration-500 motion-reduce:transition-none',
                active === i ? 'lg:opacity-100' : 'lg:opacity-35',
              )}
            >
              <p className="flex items-center gap-3 font-mono text-xs tracking-[0.18em] text-night-glow uppercase">
                <span className="tabular-nums">0{i + 1}</span>
                <span aria-hidden="true" className="h-px w-8 bg-night-line" />
                {step.eyebrow}
              </p>
              <h3 className="max-w-[18ch] text-[clamp(1.75rem,1.3rem+1.4vw,2.75rem)] leading-[1.1] font-semibold tracking-[-0.02em] text-balance text-night-fg">
                {step.title}
              </h3>
              <p className="max-w-[44ch] text-lg leading-relaxed text-night-muted">{step.body}</p>
            </div>
          </li>
        ))}
      </ol>

      <div className="hidden lg:block">
        <div className="sticky top-[14vh] h-[72vh]">
          <div className="relative h-full overflow-hidden rounded-[1.5rem] border border-night-line bg-night-2 shadow-[0_40px_120px_-40px_rgb(79_143_247/0.35)]">
            <div
              aria-hidden="true"
              className="absolute inset-x-0 top-0 z-10 h-px bg-gradient-to-r from-transparent via-night-glow/70 to-transparent"
            />
            {steps.map((step, i) => (
              <div
                key={step.key}
                className={cn(
                  'absolute inset-0 transition-opacity duration-700 motion-reduce:transition-none',
                  active === i ? 'opacity-100' : 'opacity-0',
                )}
              >
                <SceneMedia step={step} scene={scenes[i]} active={active === i} />
              </div>
            ))}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_80%_at_50%_120%,rgb(6_8_14/0.85),transparent_60%)]"
            />
            <div className="absolute inset-x-6 bottom-6 z-10 flex items-center justify-between">
              <p className="font-mono text-xs tracking-[0.18em] text-night-muted uppercase">
                {steps[active]?.eyebrow}
              </p>
              <div className="flex gap-1.5" aria-hidden="true">
                {steps.map((step, i) => (
                  <span
                    key={step.key}
                    className={cn(
                      'h-1 rounded-full transition-all duration-500',
                      active === i ? 'w-8 bg-night-fg' : 'w-3 bg-night-line',
                    )}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
