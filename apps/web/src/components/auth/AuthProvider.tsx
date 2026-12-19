'use client';

import type { SessionUser } from '@strativu/shared';
import { createContext, type ReactNode, use, useCallback, useEffect, useState } from 'react';
import { ApiClientError, fetchMe } from '@/lib/api';

type AuthState =
  | { status: 'loading'; user: null }
  | { status: 'signed-out'; user: null }
  | { status: 'signed-in'; user: SessionUser };

interface AuthContextValue {
  state: AuthState;
  /** Call after login/signup/profile edits with the user the API returned (or null on logout). */
  setUser: (user: SessionUser | null) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

/**
 * Client-side view of "who is signed in", for the header and forms. Pages stay statically
 * rendered; protected pages still check the session on the server.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ status: 'loading', user: null });

  useEffect(() => {
    const controller = new AbortController();
    fetchMe(controller.signal)
      .then((user) => setState({ status: 'signed-in', user }))
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === 'AbortError') return;
        // 401 = signed out. Any other failure: show the signed-out header rather than nothing.
        if (error instanceof ApiClientError || error instanceof Error) {
          setState({ status: 'signed-out', user: null });
        }
      });
    return () => controller.abort();
  }, []);

  const setUser = useCallback((user: SessionUser | null) => {
    setState(user ? { status: 'signed-in', user } : { status: 'signed-out', user: null });
  }, []);

  return <AuthContext value={{ state, setUser }}>{children}</AuthContext>;
}

export function useAuth(): AuthContextValue {
  const value = use(AuthContext);
  if (!value) throw new Error('useAuth must be used inside <AuthProvider>.');
  return value;
}
