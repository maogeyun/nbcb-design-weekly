'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { ABOUT_EMAIL } from '@/lib/i18n/about';

function IconCopyMark() {
  return (
    <svg
      className="v3-about-copyicon"
      width="1em"
      height="1em"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="square"
      strokeLinejoin="miter"
      aria-hidden="true"
      focusable="false"
    >
      <rect x="5.2" y="5.2" width="8.2" height="8.2" />
      <path d="M10.8 5.2V2.6H2.6v8.2h2.6" />
    </svg>
  );
}

export function AboutCopyButton({
  idle,
  copiedLabel,
}: {
  idle: string;
  copiedLabel: string;
}) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | null>(null);
  const liveId = useId();

  useEffect(() => () => {
    if (timer.current) window.clearTimeout(timer.current);
  }, []);

  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(ABOUT_EMAIL);
    } catch {
      const field = document.createElement('textarea');
      field.value = ABOUT_EMAIL;
      field.setAttribute('readonly', '');
      field.style.position = 'fixed';
      field.style.left = '-9999px';
      document.body.appendChild(field);
      field.select();
      document.execCommand('copy');
      field.remove();
    }
    setCopied(true);
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <>
      <button
        type="button"
        className={`v2-btn v3-btn-line v3-about-copy${copied ? ' is-copied' : ''}`}
        onClick={onCopy}
        aria-describedby={liveId}
      >
        <span>{copied ? copiedLabel : idle}</span>
        <IconCopyMark />
      </button>
      <span id={liveId} className="v3-sr-only" aria-live="polite">
        {copied ? copiedLabel : ''}
      </span>
    </>
  );
}
