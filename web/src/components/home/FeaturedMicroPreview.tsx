'use client';

import type { I18n } from '@/lib/i18n/translate';
import { useI18n } from '@/components/providers/I18nProvider';
import type { ReactNode } from 'react';
import type { ArticleInfographic, ArticleKeyPoint } from '@/types';
import { pad2 } from '@/lib/v3-editorial';
import { RegisterMarks } from '@/components/v3/PrintMarks';
import { GenerativeUiArt, PresetCardsArt } from './GenerativeUiArt';

interface MicroSide {
  title: string;
  items: string[];
  offset?: number;
}

/** 左列：固定、重复的旧范式。 */
function FixedArt() {
  return (
    <svg className="v3-micro-art" viewBox="0 0 320 150" fill="none" aria-hidden="true">
      <path d="M0 8H320M0 142H320" stroke="#A9AEB6" strokeDasharray="3 4" />
      {[0, 108, 216].map((x) => (
        <g key={x} transform={`translate(${x} 20)`}>
          <rect x="6" y="6" width="96" height="106" fill="#A9AEB6" />
          <rect x="0.5" y="0.5" width="96" height="106" fill="#F4F3EF" stroke="#14171F" />
          <rect x="9" y="9" width="79" height="46" fill="#C7C9CC" />
          <rect x="33" y="17" width="30" height="30" fill="#8E949A" />
          <path d="M33 32H63M48 17V47" stroke="#F4F3EF" />
          <rect x="9" y="65" width="52" height="6" fill="#14171F" />
          <rect x="9" y="78" width="74" height="4" fill="#A9AEB6" />
          <rect x="9" y="90" width="28" height="9" fill="#737980" />
        </g>
      ))}
    </svg>
  );
}

/** 右列：按需组合的新范式。 */
function ComposedArt() {
  return (
    <svg className="v3-micro-art" viewBox="0 0 320 150" fill="none" aria-hidden="true">
      <path d="M0 8H320M0 142H320" stroke="#FFFFFF" strokeOpacity="0.7" strokeDasharray="3 4" />
      <rect x="6" y="26" width="312" height="106" fill="#1A47B8" />
      <rect x="0.5" y="20.5" width="312" height="106" fill="#F4F3EF" stroke="#14171F" />
      <rect x="10" y="30" width="130" height="87" fill="#3276F9" />
      <rect x="20" y="42" width="60" height="6" fill="#FFFFFF" />
      <rect x="20" y="55" width="40" height="4" fill="#D5DFF5" />
      <rect x="78" y="88" width="12" height="20" fill="#FFFFFF" />
      <rect x="96" y="72" width="12" height="36" fill="#FFFFFF" />
      <rect x="114" y="54" width="12" height="54" fill="#FFFFFF" />
      <rect x="148" y="30" width="155" height="40" fill="#E1EAFC" />
      <rect x="158" y="41" width="80" height="6" fill="#1A47B8" />
      <rect x="158" y="55" width="120" height="4" fill="#93B4FB" />
      <rect x="148.5" y="78.5" width="74" height="38" stroke="#14171F" />
      <rect x="158" y="90" width="40" height="5" fill="#14171F" />
      <rect x="158" y="102" width="54" height="4" fill="#A9AEB6" />
      <rect x="230" y="78" width="73" height="39" fill="#14171F" />
      <path d="M252 97.5H280M273 90.5L280 97.5L273 104.5" stroke="#FFFFFF" strokeWidth="1.5" />
    </svg>
  );
}

const CUSTOM_ART: Record<string, [ReactNode, ReactNode]> = {
  'art-c489': [<PresetCardsArt key="a" />, <GenerativeUiArt key="b" />],
};

function halve(items: string[], titles: [string, string]): [MicroSide, MicroSide] {
  const cut = Math.ceil(items.length / 2);
  return [
    { title: titles[0], items: items.slice(0, cut) },
    { title: titles[1], items: items.slice(cut), offset: cut },
  ];
}

function toSides(data: ArticleInfographic, t: I18n['t']): [MicroSide, MicroSide] {
  switch (data.type) {
    case 'compare':
      return [
        { title: data.left.title, items: data.left.items.slice(0, 2) },
        { title: data.right.title, items: data.right.items.slice(0, 2) },
      ];
    case 'flow':
      return halve(
        data.steps.slice(0, 4).map((step) => step.title),
        [t('起步'), t('推进')],
      );
    case 'checklist':
      return halve(
        data.items.slice(0, data.verbatim ? 5 : 4).map((item) => item.title),
        [t('先核对'), t('再确认')],
      );
    case 'architecture':
      return halve(
        data.layers.slice(0, 4).map((layer) => layer.name),
        [t('上层'), t('下层')],
      );
    default: {
      const exhaustive: never = data;
      return exhaustive;
    }
  }
}

function Side({
  side,
  mark,
  art,
}: {
  side: MicroSide;
  mark: 'A' | 'B';
  art: ReactNode;
}) {
  return (
    <div
      className={`v2-featured-micro-compare__col v2-featured-micro-compare__col--${
        mark === 'A' ? 'left' : 'right'
      } v3-micro__side v3-micro__side--${mark.toLowerCase()}`}
    >
      <div className="v3-micro__side-head">
        <h4>{side.title}</h4>
        <span>{mark}</span>
      </div>
      {art}
      <ol className="v3-micro__items">
        {side.items.map((item, index) => (
          <li key={`${item}-${index}`}>
            <b>{pad2((side.offset ?? 0) + index + 1)}</b>
            <span>{item}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

export function FeaturedMicroPreview({
  infographic,
  keyPoints,
  articleId,
  issueNumber,
  special = false,
}: {
  infographic?: ArticleInfographic;
  keyPoints: ArticleKeyPoint[];
  articleId?: string;
  issueNumber?: number;
  special?: boolean;
}) {
  const i18n = useI18n();
  const { t } = i18n;
  if (!infographic && keyPoints.length === 0) return null;

  const [left, right] = infographic
    ? toSides(infographic, t)
    : halve(
        keyPoints.slice(0, 3).map((point) => point.title),
        [t('要点'), t('延伸')],
      );
  const [artA, artB] = (articleId && CUSTOM_ART[articleId]) || [<FixedArt key="a" />, <ComposedArt key="b" />];

  return (
    <figure className="v2-featured-micro v3-micro" data-featured-micro={infographic?.type ?? 'keypoints'}>
      <div className="v3-micro__frame">
        <RegisterMarks />
        <div className="v2-featured-micro__head v3-micro__head">
          <span className="v2-featured-micro__title">
            <b className="v3-fig-no">FIG. 01</b> — {infographic?.title ?? t('核心要点')}
          </span>
          {infographic ? (
            <span className="v2-featured-micro__type">{i18n.infographic(infographic.type)}</span>
          ) : null}
        </div>
        <div className="v2-featured-micro-compare v3-micro__body">
          <Side side={left} mark="A" art={artA} />
          <Side side={right} mark="B" art={artB} />
        </div>
      </div>
      {infographic?.caption ? (
        <figcaption className="v3-micro__caption">
          <span>{infographic.caption}</span>
          {issueNumber ? (
            <span className="v3-micro__credit">MOYU WEEKLY / {special ? 'SP' : pad2(issueNumber)}</span>
          ) : null}
        </figcaption>
      ) : null}
    </figure>
  );
}
