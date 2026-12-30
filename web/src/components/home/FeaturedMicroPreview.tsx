'use client';

import type { ArticleInfographic, ArticleKeyPoint } from '@/types';

const TYPE_LABELS: Record<ArticleInfographic['type'], string> = {
  flow: '流程拆解',
  compare: '方案对比',
  checklist: '实践清单',
  architecture: '分层架构',
};

function MicroArrow() {
  return (
    <svg
      className="v2-featured-micro-flow__arrow"
      width="14"
      height="14"
      viewBox="0 0 14 14"
      aria-hidden="true"
    >
      <path
        d="M2.2 7h8.2M8.1 4.2 11.2 7 8.1 9.8"
        fill="none"
        stroke="#3276F9"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function MicroCheck() {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
      <path
        d="M2.2 6.2 4.6 8.6 9.8 3.2"
        fill="none"
        stroke="#1E56D9"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function FlowPreview({
  data,
}: {
  data: Extract<ArticleInfographic, { type: 'flow' }>;
}) {
  const steps = data.steps.slice(0, 4);
  return (
    <ol
      className={`v2-featured-micro-flow v2-featured-micro-flow--${steps.length}`}
    >
      {steps.map((step, index) => (
        <li
          key={`${step.title}-${index}`}
          className={index === steps.length - 1 ? 'is-last' : undefined}
        >
          <article className="v2-featured-micro-flow__card">
            <span>{String(index + 1).padStart(2, '0')}</span>
            <strong>{step.title}</strong>
          </article>
          {index < steps.length - 1 ? <MicroArrow /> : null}
        </li>
      ))}
    </ol>
  );
}

function ComparePreview({
  data,
}: {
  data: Extract<ArticleInfographic, { type: 'compare' }>;
}) {
  return (
    <div className="v2-featured-micro-compare">
      <section className="v2-featured-micro-compare__col v2-featured-micro-compare__col--left">
        <h4>{data.left.title}</h4>
        <ul>
          {data.left.items.slice(0, 2).map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </section>
      <section className="v2-featured-micro-compare__col v2-featured-micro-compare__col--right">
        <h4>
          <MicroCheck />
          {data.right.title}
        </h4>
        <ul>
          {data.right.items.slice(0, 2).map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function ChecklistPreview({
  data,
}: {
  data: Extract<ArticleInfographic, { type: 'checklist' }>;
}) {
  return (
    <ol className="v2-featured-micro-check">
      {data.items.slice(0, 4).map((item, index) => (
        <li key={`${item.title}-${index}`}>
          <span className="v2-featured-micro-check__index" aria-hidden="true">
            {String(index + 1).padStart(2, '0')}
          </span>
          <strong>{item.title}</strong>
        </li>
      ))}
    </ol>
  );
}

function ArchitecturePreview({
  data,
}: {
  data: Extract<ArticleInfographic, { type: 'architecture' }>;
}) {
  const layers = data.layers.slice(0, 3);
  return (
    <div className="v2-featured-micro-arch">
      {layers.map((layer, index) => (
        <div key={`${layer.name}-${index}`} className="v2-featured-micro-arch__layer">
          <div className="v2-featured-micro-arch__row">
            <span className="v2-featured-micro-arch__name">{layer.name}</span>
            <div className="v2-featured-micro-arch__blocks">
              {layer.blocks.slice(0, 3).map((block) => (
                <span
                  key={`${block.name}-${block.note ?? ''}`}
                  className="v2-featured-micro-arch__pill"
                >
                  {block.name}
                </span>
              ))}
            </div>
          </div>
          {index < layers.length - 1 ? (
            <span className="v2-featured-micro-arch__line" aria-hidden="true" />
          ) : null}
        </div>
      ))}
    </div>
  );
}

function renderMicroBody(data: ArticleInfographic) {
  switch (data.type) {
    case 'flow':
      return <FlowPreview data={data} />;
    case 'compare':
      return <ComparePreview data={data} />;
    case 'checklist':
      return <ChecklistPreview data={data} />;
    case 'architecture':
      return <ArchitecturePreview data={data} />;
    default: {
      const exhaustive: never = data;
      return exhaustive;
    }
  }
}

export function FeaturedMicroPreview({
  infographic,
  keyPoints,
}: {
  infographic?: ArticleInfographic;
  keyPoints: ArticleKeyPoint[];
}) {
  if (infographic) {
    return (
      <div className="v2-featured-micro" data-featured-micro={infographic.type}>
        <div className="v2-featured-micro__head">
          <span className="v2-featured-micro__title">{infographic.title}</span>
          <span className="v2-featured-micro__type">
            {TYPE_LABELS[infographic.type]}
          </span>
        </div>
        {renderMicroBody(infographic)}
      </div>
    );
  }

  if (keyPoints.length === 0) return null;

  return (
    <div className="v2-featured-micro" data-featured-micro="keypoints">
      <div className="v2-featured-micro__head">
        <span className="v2-featured-micro__title">核心要点</span>
      </div>
      <ul className="v2-featured-micro-points">
        {keyPoints.slice(0, 3).map((point) => (
          <li key={point.title}>{point.title}</li>
        ))}
      </ul>
    </div>
  );
}
