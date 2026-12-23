import { Logo } from '@/components/brand/Logo';
import { Container } from '@/components/ui/Container';
import { Link } from '@/i18n/navigation';
import { SharpTitle } from './SharpTitle';

/** Closing invitation: the mark comes to rest in the middle and lights up with the button. */
export function SeatCta({ title, body, button }: { title: string; body: string; button: string }) {
  return (
    <section aria-labelledby="cta-title" data-scene="cta" className="relative">
      <Container className="flex min-h-svh flex-col items-center justify-center gap-6 pt-32 pb-20 text-center">
        <div
          data-scene-anchor
          aria-hidden="true"
          className="flex aspect-square w-[min(74vw,48svh)] items-center justify-center"
        >
          <Logo variant="mark" height={256} className="scene-still" />
        </div>
        <SharpTitle id="cta-title" className="home-heading max-w-[14ch]">
          {title}
        </SharpTitle>
        <p className="text-lg text-fg-muted">{body}</p>
        <Link href="/signup" data-scene-lit className="home-cta">
          {button}
        </Link>
      </Container>
    </section>
  );
}
