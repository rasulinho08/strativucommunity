import { getTranslations } from 'next-intl/server';
import { Container } from '@/components/ui/Container';
import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/cn';

export type LegalDoc = 'privacy' | 'terms' | 'cookies';

interface Section {
  id: string;
  title: string;
  paragraphs?: string[];
  items?: string[];
  table?: { head: string[]; rows: string[][] };
  note?: string;
}

interface Document {
  title: string;
  updated: string;
  intro: string;
  sections: Section[];
}

const DOCS: LegalDoc[] = ['privacy', 'terms', 'cookies'];

/** Long-form legal page with a sticky table of contents. Text lives in messages (legal.*). */
export async function LegalDocument({ doc }: { doc: LegalDoc }) {
  const t = await getTranslations('legal');
  // The three documents share one shape; next-intl's key type can't express that for arrays.
  const content = (t.raw as (key: string) => unknown)(doc) as Document;

  return (
    <Container className="grid grid-cols-1 gap-10 pt-10 pb-8 md:pt-16 lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-16">
      <aside className="lg:sticky lg:top-28 lg:self-start">
        <nav aria-label={t('otherDocs')} className="mb-8 flex flex-wrap gap-2 lg:flex-col lg:gap-1">
          {DOCS.map((other) => (
            <Link
              key={other}
              href={`/${other}`}
              aria-current={other === doc ? 'page' : undefined}
              className={cn(
                'inline-flex min-h-10 items-center rounded-full px-4 text-sm text-fg-muted transition-colors hover:text-fg',
                'aria-[current=page]:bg-surface-3/70 aria-[current=page]:font-semibold aria-[current=page]:text-fg',
              )}
            >
              {t(`nav.${other}`)}
            </Link>
          ))}
        </nav>
        <nav aria-label={t('contents')} className="hidden lg:block">
          <p className="eyebrow mb-3">{t('contents')}</p>
          <ol className="flex flex-col gap-1.5 text-sm">
            {content.sections.map((section, index) => (
              <li key={section.id}>
                <a
                  href={`#${section.id}`}
                  className="text-fg-muted underline-offset-4 hover:text-fg hover:underline"
                >
                  {index + 1}. {section.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>
      </aside>

      <article className="flex max-w-3xl flex-col gap-10">
        <header className="flex flex-col gap-4">
          <p className="eyebrow">{t('eyebrow')}</p>
          <h1 className="font-display text-title text-balance">{content.title}</h1>
          <p className="text-sm text-fg-subtle">{content.updated}</p>
          <p className="text-lead text-fg-muted">{content.intro}</p>
        </header>
        {content.sections.map((section, index) => (
          <section
            key={section.id}
            id={section.id}
            aria-labelledby={`${section.id}-title`}
            className="scroll-mt-28"
          >
            <h2 id={`${section.id}-title`} className="mb-4 text-heading font-semibold">
              {index + 1}. {section.title}
            </h2>
            <div className="flex flex-col gap-4 text-fg-muted">
              {section.paragraphs?.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
              {section.items ? (
                <ul className="flex list-disc flex-col gap-2 pl-6">
                  {section.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              ) : null}
              {section.table ? (
                <div className="overflow-x-auto rounded-control border border-line">
                  <table className="w-full min-w-[36rem] border-collapse text-left text-sm">
                    <thead className="bg-surface-2 text-fg">
                      <tr>
                        {section.table.head.map((cell) => (
                          <th key={cell} scope="col" className="px-4 py-3 font-semibold">
                            {cell}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {section.table.rows.map((row) => (
                        <tr key={row.join('|')} className="border-t border-line">
                          {row.map((cell, i) => (
                            <td
                              key={`${i}-${cell}`}
                              className={cn(
                                'px-4 py-3 align-top',
                                i === 0 && 'font-mono text-xs text-fg',
                              )}
                            >
                              {cell}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : null}
              {section.note ? <p>{section.note}</p> : null}
            </div>
          </section>
        ))}
      </article>
    </Container>
  );
}
