'use client';

import { useI18n } from '@/components/providers/I18nProvider';
import type { ArticleInfographic as ArticleInfographicData } from '@/types';
import { pad2 } from '@/lib/v3-editorial';
import { RegisterMarks } from '@/components/v3/PrintMarks';

function FlowArrow() {
  return (
    <span className="v2-infographic-flow__arrow" aria-hidden="true">
      <svg className="v2-infographic-arrow" width="24" height="12" viewBox="0 0 24 12">
        <path d="M0 6h23M18 1.5 23 6l-5 4.5" fill="none" stroke="#3276F9" strokeWidth="1.25" />
      </svg>
    </span>
  );
}

function ChecklistBadge() {
  return (
    <span className="v2-infographic-check__badge" aria-hidden="true">
      <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
        <rect x="0.75" y="0.75" width="18.5" height="18.5" fill="#E1EAFC" stroke="#1A47B8" strokeWidth="1.5" />
        <path d="M5 10.2 8.6 13.8 15 6.6" stroke="#1A47B8" strokeWidth="2" />
      </svg>
    </span>
  );
}

function FlowInfographic({
  data,
}: {
  data: Extract<ArticleInfographicData, { type: 'flow' }>;
}) {
  return (
    <ol className={`v2-infographic-flow v2-infographic-flow--${data.steps.length}`}>
      {data.steps.map((step, index) => (
        <li
          key={`${step.title}-${index}`}
          className={`v2-infographic-flow__step${
            index === data.steps.length - 1 ? ' is-last' : index === 0 ? ' is-first' : ''
          }`}
        >
          <article className="v2-infographic-flow__card">
            <span className="v2-infographic-flow__index">STEP {pad2(index + 1)}</span>
            <div className="v3-flow__text">
              <strong>{step.title}</strong>
              {step.desc ? <p>{step.desc}</p> : null}
            </div>
          </article>
          {index < data.steps.length - 1 ? <FlowArrow /> : null}
        </li>
      ))}
    </ol>
  );
}

function CompareInfographic({
  data,
}: {
  data: Extract<ArticleInfographicData, { type: 'compare' }>;
}) {
  return (
    <div className="v2-infographic-compare">
      {(['left', 'right'] as const).map((side) => (
        <section key={side} className={`v2-infographic-compare__col v2-infographic-compare__col--${side}`}>
          <div className="v3-compare__head">
            <span className="v3-compare__mark">{side === 'left' ? 'A' : 'B'}</span>
            <h3>{data[side].title}</h3>
          </div>
          <ul>
            {data[side].items.map((item, index) => (
              <li key={item}>
                <b aria-hidden="true">{pad2(index + 1)}</b>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

function ChecklistInfographic({
  data,
}: {
  data: Extract<ArticleInfographicData, { type: 'checklist' }>;
}) {
  return (
    <ol className="v2-infographic-check">
      {data.items.map((item, index) => (
        <li key={`${item.title}-${index}`} className="v2-infographic-check__item">
          <ChecklistBadge />
          <div>
            <strong>
              <span className="v3-check__index">{pad2(index + 1)}</span>
              {item.title}
            </strong>
            {item.desc ? <p>{item.desc}</p> : null}
          </div>
        </li>
      ))}
    </ol>
  );
}

function ArchitectureInfographic({
  data,
}: {
  data: Extract<ArticleInfographicData, { type: 'architecture' }>;
}) {
  return (
    <div className="v2-infographic-arch">
      {data.layers.map((layer, index) => (
        <div
          key={`${layer.name}-${index}`}
          className={`v2-infographic-arch__layer v3-arch__layer--${Math.min(index, 2) + 1}`}
        >
          <div className="v2-infographic-arch__row">
            <div className="v2-infographic-arch__name">
              <small>L{index + 1}</small>
              {layer.name}
            </div>
            <div className="v2-infographic-arch__blocks">
              {layer.blocks.map((block) => (
                <article key={`${block.name}-${block.note ?? ''}`} className="v2-infographic-arch__block">
                  <strong>{block.name}</strong>
                  {block.note ? <p>{block.note}</p> : null}
                </article>
              ))}
            </div>
          </div>
          {index < data.layers.length - 1 ? (
            <span className="v2-infographic-layer-arrow" aria-hidden="true" />
          ) : null}
        </div>
      ))}
    </div>
  );
}

function renderInfographicBody(data: ArticleInfographicData) {
  switch (data.type) {
    case 'flow':
      return <FlowInfographic data={data} />;
    case 'compare':
      return <CompareInfographic data={data} />;
    case 'checklist':
      return <ChecklistInfographic data={data} />;
    case 'architecture':
      return <ArchitectureInfographic data={data} />;
    default: {
      const exhaustive: never = data;
      return exhaustive;
    }
  }
}

export function ArticleInfographic({ data }: { data: ArticleInfographicData }) {
  const i18n = useI18n();
  return (
    <section
      className={`v2-infographic${data.verbatim ? ' v3-infographic--verbatim' : ''}`}
      aria-label={data.title} data-infographic={data.type}>
      <RegisterMarks />
      <div className="v2-infographic__head">
        <h2>
          <span className="v3-fig-no">FIG. 01 — </span>
          {data.title}
        </h2>
        <span className="v2-infographic__type">{i18n.infographic(data.type)}</span>
      </div>
      <div className="v3-infographic__body">{renderInfographicBody(data)}</div>
      {data.caption ? <p className="v2-infographic__caption">{data.caption}</p> : null}
    </section>
  );
}
