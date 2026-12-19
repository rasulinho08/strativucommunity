'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { useAuth } from '@/components/auth/AuthProvider';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { useRouter } from '@/i18n/navigation';
import { logout } from '@/lib/api';

export function LogoutButton() {
  const t = useTranslations('profile');
  const router = useRouter();
  const { setUser } = useAuth();
  const [busy, setBusy] = useState(false);

  return (
    <Button
      variant="secondary"
      disabled={busy}
      aria-disabled={busy}
      onClick={async () => {
        setBusy(true);
        // If the request fails (e.g. offline) the session simply expires later; the UI still
        // reflects the person's intent to sign out.
        await logout().catch(() => undefined);
        setUser(null);
        router.replace('/');
      }}
    >
      <Icon name="logout" />
      {busy ? t('loggingOut') : t('logout')}
    </Button>
  );
}
