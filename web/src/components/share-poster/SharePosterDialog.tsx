'use client';

import { useI18n } from '@/components/providers/I18nProvider';
import {
  SHARE_POSTER_COPY,
  canSharePosterFile,
  createPosterFile,
  dataUrlToPngBlob,
  downloadPosterBlob,
  generateSharePoster,
  isAbortError,
  isMobileBrowser,
  isWeChatBrowser,
} from '@/lib/share-poster';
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

const HIGHLIGHT_MS = 1800;

function focusable(root: HTMLElement): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')].filter(
    (node) => !node.hasAttribute('disabled') && node.tabIndex !== -1,
  );
}

function posterFileName(fileId: string | undefined, locale: string): string {
  return `moyu-weekly-${fileId ?? 'poster'}-${locale}.png`;
}

export function SharePosterDialog({ open, model, trigger, onClose }: SharePosterDialogProps) {
  const { locale } = useI18n();
  const copy = SHARE_POSTER_COPY[locale];
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const requestRef = useRef(0);
  const blobRef = useRef<Blob | null>(null);
  const fileRef = useRef<File | null>(null);
  const highlightTimerRef = useRef(0);
  const [status, setStatus] = useState<Status>('loading');
  const [dataUrl, setDataUrl] = useState('');
  const [hint, setHint] = useState('');
  const [banner, setBanner] = useState('');
  const [highlight, setHighlight] = useState(false);
  const [actionLabel, setActionLabel] = useState('');
  const [live, setLive] = useState('');
  const [manualUrl, setManualUrl] = useState('');
  const [copied, setCopied] = useState(false);
  const wechat = typeof navigator !== 'undefined' && isWeChatBrowser();
  const mobile = typeof navigator !== 'undefined' && isMobileBrowser();

  const shareUrl = model?.shareUrl ?? '';
  const fileName = posterFileName(model?.fileId, locale);
  const defaultHint = wechat ? copy.wechatHint : mobile ? copy.mobileHint : copy.desktopHint;

  const clearAsset = () => {
    blobRef.current = null;
    fileRef.current = null;
  };

  const pulseHighlight = () => {
    setHighlight(true);
    window.clearTimeout(highlightTimerRef.current);
    highlightTimerRef.current = window.setTimeout(() => setHighlight(false), HIGHLIGHT_MS);
  };

  const run = async (next: SharePosterModel) => {
    const ticket = ++requestRef.current;
    setStatus('loading');
    setDataUrl('');
    setHint(defaultHint);
    setBanner('');
    setHighlight(false);
    setActionLabel('');
    setManualUrl('');
    clearAsset();
    try {
      const asset = await generateSharePoster(next, 10_000);
      if (ticket !== requestRef.current) return;
      const file = createPosterFile(asset.blob, posterFileName(next.fileId, next.locale));
      blobRef.current = asset.blob;
      fileRef.current = file;
      setDataUrl(asset.dataUrl);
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
      setBanner('');
      setHighlight(false);
      setActionLabel('');
      clearAsset();
      window.clearTimeout(highlightTimerRef.current);
      return;
    }
    if (!model) {
      setStatus('error');
      setDataUrl('');
      clearAsset();
      return;
    }
    void run(model);
    return () => {
      requestRef.current += 1;
      window.clearTimeout(highlightTimerRef.current);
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

  const savePoster = async () => {
    if (status !== 'success' || !dataUrl) return;
    if (wechat) {
      setHint(copy.wechatSave);
      setBanner(copy.wechatSave);
      setLive(copy.wechatSave);
      setActionLabel('');
      pulseHighlight();
      return;
    }

    let blob = blobRef.current;
    if (!blob) {
      blob = dataUrlToPngBlob(dataUrl);
      blobRef.current = blob;
    }
    const file = fileRef.current ?? createPosterFile(blob, fileName);
    fileRef.current = file;

    if (mobile && canSharePosterFile(file) && typeof navigator.share === 'function') {
      setActionLabel(copy.sharing);
      setLive(copy.sharing);
      try {
        await navigator.share({ files: [file], title: copy.button });
        setActionLabel('');
        setLive('');
        return;
      } catch (error) {
        if (isAbortError(error)) {
          setActionLabel('');
          setLive('');
          return;
        }
      }
    }

    downloadPosterBlob(blob, fileName);
    if (mobile) {
      setHint(copy.mobileDownloadHint);
      setBanner(copy.mobileDownloadHint);
      setLive(copy.mobileDownloadHint);
      setActionLabel('');
      pulseHighlight();
      return;
    }
    setHint(copy.downloadStarted);
    setBanner('');
    setLive(copy.downloadStarted);
    setActionLabel(copy.downloadStarted);
    window.setTimeout(() => {
      setActionLabel('');
      setLive('');
    }, 2000);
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
        <div className="share-poster-dialog__stage" data-poster-highlight={highlight ? 'true' : undefined}>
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
        {banner ? (
          <p className="share-poster-dialog__banner" role="status">
            {banner}
          </p>
        ) : null}
        {status === 'error' ? (
          <button type="button" className="share-poster-dialog__retry" onClick={() => model && void run(model)}>
            {copy.retry}
          </button>
        ) : null}
        <div className="share-poster-dialog__actions">
          <button
            type="button"
            className="share-poster-dialog__download"
            disabled={status !== 'success'}
            data-poster-action={wechat && highlight ? 'wechat' : undefined}
            onClick={() => void savePoster()}
          >
            {actionLabel || copy.download}
          </button>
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
