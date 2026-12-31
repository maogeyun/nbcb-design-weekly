'use client';

import { useI18n } from '@/components/providers/I18nProvider';
import { SHARE_POSTER_COPY, buildShareUrl } from '@/lib/share-poster';
import type { SharePosterModel } from '@/lib/share-poster';
import { useCallback, useEffect, useRef, useState } from 'react';
import { SharePosterDialog } from './SharePosterDialog';

interface SharePosterButtonProps {
  className?: string;
  variant?: 'cover' | 'ghost';
  buildModel: (shareUrl: string) => SharePosterModel;
}

const VARIANT_CLASS = {
  cover: 'v2-btn v3-btn-line v3-btn-cover',
  ghost: 'v2-btn v2-btn--ghost v2-btn--small',
} as const;

export function SharePosterButton({ className, variant = 'ghost', buildModel }: SharePosterButtonProps) {
  const { locale } = useI18n();
  const copy = SHARE_POSTER_COPY[locale];
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [model, setModel] = useState<SharePosterModel | null>(null);
  const [trigger, setTrigger] = useState<HTMLElement | null>(null);

  const snapshot = useCallback(() => {
    const shareUrl = buildShareUrl(window.location.pathname, locale, window.location.search);
    return buildModel(shareUrl);
  }, [buildModel, locale]);

  const openDialog = () => {
    setTrigger(buttonRef.current);
    try {
      setModel(snapshot());
    } catch {
      setModel(null);
    }
    setOpen(true);
  };

  const closeDialog = useCallback(() => {
    setOpen(false);
    setModel(null);
  }, []);

  useEffect(() => {
    if (!open) return;
    try {
      setModel(snapshot());
    } catch {
      setModel(null);
    }
  }, [locale, open, snapshot]);

  useEffect(() => {
    if (!open) return;
    const onLeave = () => closeDialog();
    window.addEventListener('pagehide', onLeave);
    return () => window.removeEventListener('pagehide', onLeave);
  }, [open, closeDialog]);

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        className={`${VARIANT_CLASS[variant]} v3-share-poster-btn${className ? ` ${className}` : ''}`}
        data-share-poster-open=""
        onClick={openDialog}
      >
        <svg
          className="v3-arrow v3-share-poster-btn__icon"
          viewBox="0 0 16 16"
          width="1em"
          height="1em"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          focusable="false"
        >
          <path d="M8 1.5v8M5 4.2 8 1.5l3 2.7M3.5 7.5H3A1.5 1.5 0 0 0 1.5 9v4A1.5 1.5 0 0 0 3 14.5h10A1.5 1.5 0 0 0 14.5 13V9A1.5 1.5 0 0 0 13 7.5h-.5" />
        </svg>
        {copy.button}
      </button>
      <SharePosterDialog open={open} model={model} trigger={trigger} onClose={closeDialog} />
    </>
  );
}
