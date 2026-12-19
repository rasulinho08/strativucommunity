'use client';

import { useTranslations } from 'next-intl';
import { type ComponentProps, useState } from 'react';
import { TextField } from './TextField';

type PasswordFieldProps = Omit<ComponentProps<typeof TextField>, 'type' | 'trailing'>;

/** Password input with a show/hide toggle (a real button, announced as pressed/not pressed). */
export function PasswordField(props: PasswordFieldProps) {
  const t = useTranslations('common');
  const [visible, setVisible] = useState(false);

  return (
    <TextField
      {...props}
      type={visible ? 'text' : 'password'}
      spellCheck={false}
      autoCapitalize="none"
      trailing={(inputId) => (
        <button
          type="button"
          aria-controls={inputId}
          aria-pressed={visible}
          aria-label={visible ? t('hidePassword') : t('showPassword')}
          onClick={() => setVisible((v) => !v)}
          className="flex size-11 items-center justify-center rounded-[8px] text-fg-muted hover:text-fg"
        >
          <svg
            viewBox="0 0 24 24"
            aria-hidden="true"
            className="size-5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
            <circle cx="12" cy="12" r="3" />
            {visible ? null : <path d="M4 20 20 4" />}
          </svg>
        </button>
      )}
    />
  );
}
