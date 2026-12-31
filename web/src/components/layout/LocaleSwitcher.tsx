'use client';

import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { setLocale, useI18n } from '@/components/providers/I18nProvider';
import { HTML_LANG, LOCALES, LOCALE_OPTIONS, type Locale } from '@/lib/i18n/locale';

/** 宽屏平铺三段；窄屏收成一个触发按钮，展开后仍是同一组按钮。 */
export function LocaleSwitcher() {
  const { locale, t } = useI18n();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const groupRef = useRef<HTMLDivElement>(null);
  const groupId = useId();
  const label = t('切换语言');

  const options = () => Array.from(groupRef.current?.querySelectorAll<HTMLButtonElement>('button') ?? []);

  useEffect(() => {
    if (!open) return;
    groupRef.current?.querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus();
    const onPointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', onPointer);
    return () => document.removeEventListener('pointerdown', onPointer);
  }, [open]);

  const close = () => {
    setOpen(false);
    triggerRef.current?.focus();
  };

  const choose = (next: Locale) => {
    setLocale(next);
    if (open) close();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape' && open) {
      event.stopPropagation();
      close();
      return;
    }
    const items = options();
    const index = items.indexOf(event.target as HTMLButtonElement);
    if (index < 0) return;
    const moves: Record<string, number> = {
      ArrowRight: index + 1,
      ArrowDown: index + 1,
      ArrowLeft: index - 1,
      ArrowUp: index - 1,
      Home: 0,
      End: items.length - 1,
    };
    const target = moves[event.key];
    if (target === undefined) return;
    event.preventDefault();
    items[(target + items.length) % items.length].focus();
  };

  return (
    <div
      ref={rootRef}
      className={`v3-locale${open ? ' is-open' : ''}`}
      data-locale-switcher=""
      onKeyDown={onKeyDown}
      onBlur={(event) => {
        if (open && event.relatedTarget && !rootRef.current?.contains(event.relatedTarget as Node)) setOpen(false);
      }}
    >
      <button
        ref={triggerRef}
        type="button"
        className="v3-locale__trigger"
        aria-expanded={open}
        aria-controls={groupId}
        aria-label={`${label}: ${LOCALE_OPTIONS[locale].name}`}
        onClick={() => setOpen((value) => !value)}
      >
        <span lang={HTML_LANG[locale]}>{LOCALE_OPTIONS[locale].short}</span>
        <svg width="10" height="10" viewBox="0 0 10 10" fill="none" aria-hidden="true">
          <path d="M2 3.5 5 6.5 8 3.5" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      </button>
      <div ref={groupRef} id={groupId} className="v3-locale__group" role="group" aria-label={label}>
        {LOCALES.map((item) => (
          <button
            key={item}
            type="button"
            className="v3-locale__option"
            data-locale-option={item}
            lang={HTML_LANG[item]}
            aria-pressed={item === locale}
            aria-label={LOCALE_OPTIONS[item].name}
            title={LOCALE_OPTIONS[item].name}
            onClick={() => choose(item)}
          >
            <span className="v3-locale__short">{LOCALE_OPTIONS[item].short}</span>
            <span className="v3-locale__name" aria-hidden="true">
              {LOCALE_OPTIONS[item].name}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
