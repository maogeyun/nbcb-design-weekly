'use client';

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

  const value = useMemo(() => ({ showToast }), [showToast]);

  return (
    <PublicToastContext.Provider value={value}>
      {children}
      {message ? (
        <div className="v2-public-toast" role="status" aria-live="polite">
          {message}
        </div>
      ) : null}
    </PublicToastContext.Provider>
  );
}

export function usePublicToast(): PublicToastContextValue {
  const ctx = useContext(PublicToastContext);
  if (!ctx) {
    return {
      showToast: () => undefined,
    };
  }
  return ctx;
}

export function downloadToastLabel(filename?: string | null): string {
  const name = filename?.trim();
  return name ? `已开始下载 ${name}` : '已开始下载';
}
