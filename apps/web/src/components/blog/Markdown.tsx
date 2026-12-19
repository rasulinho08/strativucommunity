import ReactMarkdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { cn } from '@/lib/cn';

/**
 * Post text. Markdown only: raw HTML in the source is never rendered (no rehype-raw), and
 * react-markdown drops javascript: and other unsafe URL schemes. Headings are shifted down
 * one level because the post title is the page's h1.
 */
const components: Components = {
  h1: ({ children }) => <h2 className="mt-10 mb-4 font-display text-title">{children}</h2>,
  h2: ({ children }) => <h3 className="mt-10 mb-3 font-display text-heading">{children}</h3>,
  h3: ({ children }) => <h4 className="mt-8 mb-3 text-lead font-semibold">{children}</h4>,
  h4: ({ children }) => <h5 className="mt-6 mb-2 font-semibold">{children}</h5>,
  h5: ({ children }) => <h6 className="mt-6 mb-2 font-semibold">{children}</h6>,
  h6: ({ children }) => <p className="mt-6 mb-2 font-semibold">{children}</p>,
  p: ({ children }) => <p className="my-5">{children}</p>,
  a: ({ href, children }) => (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer nofollow ugc"
      className="text-accent underline underline-offset-4 hover:decoration-2"
    >
      {children}
    </a>
  ),
  ul: ({ children }) => <ul className="my-5 list-disc space-y-2 pl-6">{children}</ul>,
  ol: ({ children }) => <ol className="my-5 list-decimal space-y-2 pl-6">{children}</ol>,
  blockquote: ({ children }) => (
    <blockquote className="my-6 border-l-4 border-accent/60 pl-5 text-fg-muted italic">
      {children}
    </blockquote>
  ),
  hr: () => <hr className="my-10 border-line" />,
  img: ({ src, alt }) =>
    typeof src === 'string' ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt={alt ?? ''}
        loading="lazy"
        referrerPolicy="no-referrer"
        className="my-6 h-auto max-w-full rounded-control"
      />
    ) : null,
  pre: ({ children }) => (
    <pre className="my-6 overflow-x-auto rounded-control border border-line bg-canvas p-4 text-sm">
      {children}
    </pre>
  ),
  code: ({ className, children }) => (
    <code
      className={cn('font-mono text-[0.9em]', !className && 'rounded bg-surface px-1.5 py-0.5')}
    >
      {children}
    </code>
  ),
  table: ({ children }) => (
    <div className="my-6 overflow-x-auto">
      <table className="w-full border-collapse text-left text-sm">{children}</table>
    </div>
  ),
  th: ({ children }) => (
    <th className="border-b border-line px-3 py-2 font-semibold">{children}</th>
  ),
  td: ({ children }) => <td className="border-b border-line/60 px-3 py-2">{children}</td>,
};

export function Markdown({ children }: { children: string }) {
  return (
    <div className="text-lg leading-8 break-words">
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
        {children}
      </ReactMarkdown>
    </div>
  );
}
