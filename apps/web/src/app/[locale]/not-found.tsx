import { useTranslations } from 'next-intl';
import { ButtonLink } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';

export default function NotFound() {
  const t = useTranslations();

  return (
    <Container className="flex flex-col items-start gap-6 py-24">
      <h1 className="font-display text-title">{t('notFound.title')}</h1>
      <p className="text-lead text-fg-muted">{t('notFound.body')}</p>
      <ButtonLink href="/" variant="secondary">
        {t('common.backHome')}
      </ButtonLink>
    </Container>
  );
}
