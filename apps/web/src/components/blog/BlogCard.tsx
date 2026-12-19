import type { BlogPostSummary } from '@strativu/shared';
import { useFormatter, useLocale, useTranslations } from 'next-intl';
import { Badge } from '@/components/ui/Badge';
import { Link } from '@/i18n/navigation';

/** One post in the blog list. The whole card is the link. */
export function BlogCard({ post }: { post: BlogPostSummary }) {
  const t = useTranslations('blog');
  const format = useFormatter();
  const locale = useLocale();
  const date = post.publishedAt
    ? format.dateTime(new Date(post.publishedAt), { dateStyle: 'long' })
    : null;

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-panel border border-line bg-surface/70 transition-colors focus-within:border-accent hover:border-accent/60">
      {post.coverImageUrl ? (
        // Cover images come from Medium / LinkedIn CDNs, so a plain <img> avoids a remote allowlist.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={post.coverImageUrl}
          alt=""
          loading="lazy"
          referrerPolicy="no-referrer"
          className="aspect-[16/9] w-full object-cover"
        />
      ) : null}
      <div className="flex flex-1 flex-col gap-3 p-5">
        <div className="flex flex-wrap items-center gap-2">
          {post.source !== 'native' ? (
            <Badge tone="accent">{t(`sources.${post.source}`)}</Badge>
          ) : null}
          {post.language !== locale ? <Badge>{t(`languages.${post.language}`)}</Badge> : null}
          {date ? (
            <time dateTime={post.publishedAt ?? undefined} className="text-sm text-fg-muted">
              {date}
            </time>
          ) : null}
        </div>
        <h2 className="font-display text-heading text-balance">
          {/* Stretched link: the card is one target, the heading is its accessible name. */}
          <Link
            href={`/blog/${post.slug}`}
            className="rounded-md after:absolute after:inset-0 after:content-['']"
          >
            {post.title}
          </Link>
        </h2>
        {post.excerpt ? <p className="text-fg-muted">{post.excerpt}</p> : null}
        <p className="mt-auto pt-2 text-sm text-fg-muted">{t('by', { author: post.authorName })}</p>
      </div>
    </article>
  );
}
