'use client';

import { useI18n } from '@/components/providers/I18nProvider';
import type { ReactNode } from 'react';
import Image from 'next/image';
import { OCTOPUS_PATH } from './octopus-path';

export function BrandIcon({ size, className }: { size: number; className?: string }) {
  return (
    <Image
      src="/brand/moyu-weekly-icon.svg"
      alt=""
      width={size}
      height={size}
      priority
      unoptimized
      className={`v3-brand-icon${className ? ` ${className}` : ''}`}
    />
  );
}

export function OctopusMark({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 675.138 707.99" fill="currentColor" aria-hidden="true">
      <path d={OCTOPUS_PATH} />
    </svg>
  );
}

/** 四角 9×9 套准十字，父元素需为定位元素。 */
export function RegisterMarks({ tone = 'ink' }: { tone?: 'ink' | 'light' }) {
  return (
    <span className={`v3-register v3-register--${tone}`} aria-hidden="true">
      <i className="v3-cross v3-cross--tl" />
      <i className="v3-cross v3-cross--tr" />
      <i className="v3-cross v3-cross--bl" />
      <i className="v3-cross v3-cross--br" />
    </span>
  );
}

export function PaperGrain() {
  return (
    <svg className="v3-grain" aria-hidden="true" focusable="false">
      <filter id="v3-paper-grain">
        <feTurbulence type="fractalNoise" baseFrequency="0.78" numOctaves="3" stitchTiles="stitch" />
        <feColorMatrix type="saturate" values="0" />
      </filter>
      <rect width="100%" height="100%" filter="url(#v3-paper-grain)" />
    </svg>
  );
}

export function SectionHead({
  title,
  en,
  extra,
}: {
  title: ReactNode;
  en: string;
  extra?: ReactNode;
}) {
  const { locale } = useI18n();
  return (
    <div className="v2-section-head v3-section-head">
      <h2 className="v2-section-title v3-section-title">
        {title} {locale === 'en' ? null : <em lang="en">{en}</em>}
      </h2>
      {extra ? <div className="v3-section-extra">{extra}</div> : null}
    </div>
  );
}

/** 正文区块标头：中文名 + 等宽英文副标。 */
export function BlockTitle({ title, en, muted = false }: { title: string; en: string; muted?: boolean }) {
  const { locale } = useI18n();
  return (
    <h2 className={`v2-article-block-title${muted ? ' v3-block-title--muted' : ''}`}>
      {locale === 'en' ? (
        title
      ) : (
        <>
          {title} · <span lang="en">{en}</span>
        </>
      )}
    </h2>
  );
}

/** 页头标题旁的英文副标，英文界面不重复显示。 */
export function TitleAside({ en }: { en: string }) {
  const { locale } = useI18n();
  return locale === 'en' ? null : <em lang="en">{en}</em>;
}
