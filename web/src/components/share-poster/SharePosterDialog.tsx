'use client';

import { useI18n } from '@/components/providers/I18nProvider';
import { SHARE_POSTER_COPY, generateSharePoster, isMobileBrowser, isWeChatBrowser } from '@/lib/share-poster';
import type { SharePosterModel } from '@/lib/share-poster';
import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

type Status = 'loading' | 'success' | 'error';

interface SharePosterDialogProps {
  open: boolean;
  model: SharePosterModel | null;
  trigger: HTMLElement | null;
  onClose: () => void;
}

function focusable(root: HTMLElement): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')].filter(
    (node) => !node.hasAttribute('disabled') && node.tabIndex !== -1,
  );
}

export function SharePosterDialog({ open, model, trigger, onClose }: SharePosterDialogProps) {
  const { locale } = useI18n();
  const copy = SHARE_POSTER_COPY[locale];
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const requestRef = useRef(0);
  const [status, setStatus] = useState<Status>('loading');
  const [dataUrl, setDataUrl] = useState('');
  const [hint, setHint] = useState('');
  const [live, setLive] = useState('');
  const [manualUrl, setManualUrl] = useState('');
  const [copied, setCopied] = useState(false);
  const wechat = typeof navigator !== 'undefined' && isWeChatBrowser();
  const mobile = typeof navigator !== 'undefined' && isMobileBrowser();

  const shareUrl = model?.shareUrl ?? '';

  const defaultHint = wechat ? copy.wechatHint : mobile ? copy.mobileHint : copy.desktopHint;

  const run = async (next: SharePosterModel) => {
    const ticket = ++requestRef.current;
    setStatus('loading');
    setDataUrl('');
    setHint(defaultHint);
    setManualUrl('');
    try {
      const url = await generateSharePoster(next, 10_000);
      if (ticket !== requestRef.current) return;
      setDataUrl(url);
      setStatus('success');
    } catch {
      if (ticket !== requestRef.current) return;
      setStatus('error');
    }
  };

  useEffect(() => {
    if (!open) {
      requestRef.current += 1;
      setDataUrl('');
      return;
    }
    if (!model) {
      setStatus('error');
      setDataUrl('');
      return;
    }
    void run(model);
    return () => {
      requestRef.current += 1;
    };
    // regenerate when the snapshot identity or locale changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, model?.shareUrl, model?.fileId, locale]);

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const node = dialogRef.current;
    node?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== 'Tab' || !dialogRef.current) return;
      const items = focusable(dialogRef.current);
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener('keydown', onKey);
      trigger?.focus();
    };
  }, [open, onClose, trigger]);

  const copyLink = async () => {
    const ok = await writeClipboard(shareUrl);
    if (ok) {
      setCopied(true);
      setLive(copy.copied);
      setManualUrl('');
      window.setTimeout(() => {
        setCopied(false);
        setLive('');
      }, 2000);
      return;
    }
    setLive(copy.copyFail);
    setManualUrl(shareUrl);
  };

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div className="share-poster-root">
      <button type="button" className="share-poster-mask" aria-label={copy.close} onClick={onClose} />
      <div
        ref={dialogRef}
        className="share-poster-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-busy={status === 'loading'}
        tabIndex={-1}
      >
        <div className="share-poster-dialog__bar">
          <h2 id={titleId}>{copy.button}</h2>
          <button type="button" className="share-poster-dialog__close" onClick={onClose} aria-label={copy.close}>
            ×
          </button>
        </div>
        <div className="share-poster-dialog__stage">
          {status === 'loading' ? (
            <div className="share-poster-skeleton" aria-hidden="true">
              <i />
              <i />
              <i />
            </div>
          ) : null}
          {status === 'success' && dataUrl ? (
            // Real <img> is required so WeChat can long-press save.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              className="share-poster-dialog__image"
              src={dataUrl}
              alt={copy.alt(model?.altTitle ?? '')}
              width={900}
              height={1440}
            />
          ) : null}
          {status === 'error' ? <p className="share-poster-dialog__error">{copy.failed}</p> : null}
        </div>
        {status === 'loading' ? <p className="share-poster-dialog__hint">{copy.creating}</p> : null}
        {status !== 'loading' ? <p className="share-poster-dialog__hint">{hint || defaultHint}</p> : null}
        {status === 'error' ? (
          <button type="button" className="share-poster-dialog__retry" onClick={() => model && void run(model)}>
            {copy.retry}
          </button>
        ) : null}
        <div className="share-poster-dialog__actions">
          {status === 'success' && dataUrl && !wechat ? (
            <a
              className="share-poster-dialog__download"
              href={dataUrl}
              download={`moyu-weekly-${model?.fileId ?? 'poster'}-${locale}.png`}
            >
              {copy.download}
            </a>
          ) : (
            <button
              type="button"
              className="share-poster-dialog__download"
              disabled={status !== 'success'}
              onClick={() => {
                if (wechat) setHint(copy.wechatSave);
              }}
            >
              {copy.download}
            </button>
          )}
          <button type="button" className="share-poster-dialog__copy" onClick={() => void copyLink()}>
            {copied ? copy.copied : copy.copy}
          </button>
        </div>
        {manualUrl ? (
          <input className="share-poster-dialog__manual" readOnly value={manualUrl} onFocus={(event) => event.currentTarget.select()} />
        ) : null}
        <div className="share-poster-live" aria-live="polite">
          {live}
        </div>
      </div>
    </div>,
    document.body,
  );
}

async function writeClipboard(value: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(value);
    return true;
  } catch {
    try {
      const area = document.createElement('textarea');
      area.value = value;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.left = '-9999px';
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand('copy');
      area.remove();
      return ok;
    } catch {
      return false;
    }
  }
}
