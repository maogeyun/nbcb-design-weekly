'use client';

import type { ArticleInfographic as ArticleInfographicData } from '@/types';

const TYPE_LABELS: Record<ArticleInfographicData['type'], string> = {
  flow: '流程拆解',
  compare: '方案对比',
  checklist: '实践清单',
  architecture: '分层架构',
};

function FlowArrow({ direction }: { direction: 'right' | 'down' }) {
  if (direction === 'down') {
    return (
      <svg
        className="v2-infographic-arrow v2-infographic-arrow--down"
        width="20"
        height="20"
        viewBox="0 0 20 20"
        aria-hidden="true"
      >
        <path
          d="M10 3.5v11.2M5.8 11.2 10 15.5l4.2-4.3"
          fill="none"
          stroke="#E5952A"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  return (
    <svg
      className="v2-infographic-arrow v2-infographic-arrow--right"
      width="20"
      height="20"
      viewBox="0 0 20 20"
      aria-hidden="true"
    >
      <path
        d="M3.5 10h11.2M11.2 5.8 15.5 10l-4.3 4.2"
        fill="none"
        stroke="#E5952A"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function LayerArrow() {
  return (
    <svg
      className="v2-infographic-layer-arrow"
      width="20"
      height="14"
      viewBox="0 0 20 14"
      aria-hidden="true"
    >
      <path
        d="M10 1.5v8.2M6.4 7.2 10 11.2l3.6-4"
        fill="none"
        stroke="#E5952A"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <path
        d="M3.4 8.2 6.3 11l6.3-6.4"
        fill="none"
        stroke="#8A5108"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ChecklistBadge({ index }: { index: number }) {
  return (
    <span className="v2-infographic-check__badge" aria-hidden="true">
      <svg width="24" height="24" viewBox="0 0 24 24">
        <rect
          x="1.5"
          y="1.5"
          width="21"
          height="21"
          rx="7"
          fill="#FFF6EA"
          stroke="#FFD397"
        />
        <text
          x="12"
          y="16"
          textAnchor="middle"
          fill="#8A5108"
          fontSize="10"
          fontWeight="600"
        >
          {String(index + 1).padStart(2, '0')}
        </text>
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
            index === data.steps.length - 1 ? ' is-last' : ''
          }`}
        >
          <article className="v2-infographic-flow__card">
            <span className="v2-infographic-flow__index">
              {String(index + 1).padStart(2, '0')}
            </span>
            <strong>{step.title}</strong>
            <p>{step.desc}</p>
          </article>
          {index < data.steps.length - 1 ? (
            <>
              <span className="v2-infographic-flow__arrow v2-infographic-flow__arrow--desktop">
                <FlowArrow direction="right" />
              </span>
              <span className="v2-infographic-flow__arrow v2-infographic-flow__arrow--mobile">
                <FlowArrow direction="down" />
              </span>
            </>
          ) : null}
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
      <section className="v2-infographic-compare__col v2-infographic-compare__col--left">
        <h3>{data.left.title}</h3>
        <ul>
          {data.left.items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </section>
      <div className="v2-infographic-compare__vs" aria-hidden="true">
        VS
      </div>
      <section className="v2-infographic-compare__col v2-infographic-compare__col--right">
        <h3>
          <CheckIcon />
          {data.right.title}
        </h3>
        <ul>
          {data.right.items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </section>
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
          <ChecklistBadge index={index} />
          <div>
            <strong>{item.title}</strong>
            <p>{item.desc}</p>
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
        <div key={`${layer.name}-${index}`} className="v2-infographic-arch__layer">
          <div className="v2-infographic-arch__row">
            <div className="v2-infographic-arch__name">{layer.name}</div>
            <div className="v2-infographic-arch__blocks">
              {layer.blocks.map((block) => (
                <article
                  key={`${block.name}-${block.note ?? ''}`}
                  className="v2-infographic-arch__block"
                >
                  <strong>{block.name}</strong>
                  {block.note ? <p>{block.note}</p> : null}
                </article>
              ))}
            </div>
          </div>
          {index < data.layers.length - 1 ? <LayerArrow /> : null}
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

export function ArticleInfographic({
  data,
}: {
  data: ArticleInfographicData;
}) {
  return (
    <section className="v2-infographic" aria-label={data.title}>
      <div className="v2-infographic__head">
        <h2>{data.title}</h2>
        <span className="v2-infographic__type">{TYPE_LABELS[data.type]}</span>
      </div>
      {renderInfographicBody(data)}
      {data.caption ? <p className="v2-infographic__caption">{data.caption}</p> : null}
    </section>
  );
}
