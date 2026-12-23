import { Logo } from '@/components/brand/Logo';
import { Container } from '@/components/ui/Container';
import { Link } from '@/i18n/navigation';
import { SharpTitle } from './SharpTitle';

export interface Program {
  key: string;
  title: string;
  body: string;
  href: '/events' | '/mentorship' | '/blog';
  cta: string;
}

/** What people do in the community; the 3D mark drops in beside the list and stays there. */
export function Programs({ title, steps }: { title: string; steps: Program[] }) {
  return (
    <section aria-labelledby="programs-title" data-scene="programs" className="relative">
      <Container className="grid items-center gap-10 py-24 md:py-32 lg:grid-cols-2 lg:gap-16">
        <div className="flex flex-col gap-8 lg:gap-12">
          <SharpTitle id="programs-title" className="home-heading max-w-[13ch]">
            {title}
          </SharpTitle>
          <ul className="flex flex-col border-b border-line">
            {steps.map((step) => (
              <li key={step.key} className="flex flex-col gap-2 border-t border-line py-6 lg:py-7">
                <h3 className="text-2xl font-semibold tracking-[-0.03em] lg:text-3xl">
                  {step.title}
                </h3>
                <p className="max-w-[44ch] text-fg-muted lg:text-lg">{step.body}</p>
                <Link
                  href={step.href}
                  data-scene-lit
                  className="inline-flex min-h-11 items-center self-start font-semibold underline decoration-line-strong decoration-2 underline-offset-8 hover:decoration-primary"
                >
                  {step.cta}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div
          data-scene-anchor
          aria-hidden="true"
          className="order-first mx-auto flex h-60 w-full items-center justify-center lg:order-none lg:h-[min(70svh,34rem)]"
        >
          <Logo variant="mark" height={220} className="scene-still" />
        </div>
      </Container>
    </section>
  );
}
