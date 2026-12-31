'use client';

import type { Locale } from '@/lib/i18n/locale';
import { getI18n } from '@/lib/i18n/translate';
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';

interface PublicToastContextValue {
  showToast: (message: string) => void;
  toastMessage: string | null;
}

const PublicToastContext = createContext<PublicToastContextValue | null>(null);

export function PublicToastProvider({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);

  const showToast = useCallback((next: string) => {
    setMessage(next);
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
    }
    timerRef.current = window.setTimeout(() => {
      setMessage(null);
      timerRef.current = null;
    }, 2200);
  }, []);

  const value = useMemo(
    () => ({ showToast, toastMessage: message }),
    [showToast, message],
  );

  return (
    <PublicToastContext.Provider value={value}>{children}</PublicToastContext.Provider>
  );
}

export function PublicToastViewport() {
  const ctx = useContext(PublicToastContext);
  const message = ctx?.toastMessage ?? null;
  if (!message) return null;
  return (
    <div className="v2-public-toast" role="status" aria-live="polite">
      {message}
    </div>
  );
}

export function usePublicToast(): Pick<PublicToastContextValue, 'showToast'> {
  const ctx = useContext(PublicToastContext);
  if (!ctx) {
    return {
      showToast: () => undefined,
    };
  }
  return ctx;
}

export function downloadToastLabel(filename?: string | null, locale: Locale = 'zh'): string {
  return getI18n(locale).downloadToast(filename);
}
