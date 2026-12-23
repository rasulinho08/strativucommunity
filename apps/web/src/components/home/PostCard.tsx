import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/cn';
import type { CarouselPost } from './BlogCarousel';

const FACE = [
  'bg-primary text-on-primary',
  'bg-surface-3 text-fg',
  'bg-fg text-canvas',
  'bg-surface text-fg ring-1 ring-line-strong ring-inset',
] as const;

/** A post as a solid card whose title is the cover (its image sits on top when it has one). */
export function PostCard({
  post,
  index,
  opensInNewTab,
}: {
  post: CarouselPost;
  index: number;
  opensInNewTab: string;
}) {
  const inner = (
    <>
      {post.cover ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={post.cover}
          alt=""
          loading="lazy"
          referrerPolicy="no-referrer"
          className="-mx-7 -mt-7 mb-6 aspect-[16/10] w-[calc(100%+3.5rem)] max-w-none object-cover"
        />
      ) : null}
      <span
        lang={post.lang}
        className={cn(
          'font-semibold tracking-[-0.03em] text-balance',
          post.cover
            ? 'line-clamp-4 text-xl leading-snug'
            : 'line-clamp-8 text-[1.75rem] leading-[1.12]',
        )}
      >
        {post.title}
      </span>
      <span className="mt-auto flex items-baseline justify-between gap-4 pt-6 text-sm">
        <span className="font-medium">{post.author}</span>
        <span className="truncate">{post.date ?? post.source}</span>
      </span>
    </>
  );
  const cls = cn(
    'flex h-full w-full flex-col overflow-hidden rounded-3xl p-7 transition-[translate] duration-300 hover:-translate-y-2 motion-reduce:hover:translate-y-0',
    FACE[index % FACE.length],
  );
  return post.href.startsWith('http') ? (
    <a href={post.href} target="_blank" rel="noopener noreferrer" className={cls}>
      {inner}
      <span className="sr-only">{opensInNewTab}</span>
    </a>
  ) : (
    <Link href={post.href} className={cls}>
      {inner}
    </Link>
  );
}
