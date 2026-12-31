'use client';

import Link from 'next/link';
import { useI18n, useLocaleOverlay } from '@/components/providers/I18nProvider';
import { formatIssueLabel, padIssueNumber } from '@/lib/v2-content';
import { SectionHead, TitleAside } from '@/components/v3/PrintMarks';
import { ArrowRight } from '@/components/v3/V3Arrows';

const COLUMNS = [
  { key: 'ui_design', tone: 'ui', en: 'Interface' },
  { key: 'design_experience', tone: 'exp', en: 'Practice' },
  { key: 'ai_frontier', tone: 'ai', en: 'Frontier' },
] as const;

export function AboutPageClient({
  latest,
  issueCount,
  articleTotal,
  skillCount,
}: {
  latest: { id: string; title: string; issue_number: number } | null;
  issueCount: number;
  articleTotal: number;
  skillCount: number;
}) {
  const i18n = useI18n();
  const copy = i18n.about;
  const overlay = useLocaleOverlay();
  const translated = latest ? overlay.issues[latest.id]?.title : undefined;
  const latestLabel = latest
    ? formatIssueLabel(
        typeof translated === 'string' && translated.trim() ? { ...latest, title: translated } : latest,
        i18n.locale,
      )
    : '';
  const steps = copy.steps(skillCount);

  return (
    <div className="v2-page v3-about">
      <section className="v2-about-hero">
        <div className="v3-about__intro">
          <p className="v3-meta">COLOPHON / ABOUT MOYU WEEKLY</p>
          <h1 className="v2-page-title">
            {copy.title} <TitleAside en="About" />
          </h1>
          <p className="v2-page-desc">
            {copy.intro}
          </p>
        </div>
        <ol className="v3-about__steps">
          {steps.map((step, index) => (
            <li key={step.title}>
              <span>{padIssueNumber(index + 1)}</span>
              <div>
                <strong>{step.title}</strong>
                <p>{step.desc}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="v2-about-card">
        <SectionHead
          title={copy.sections}
          en="Sections"
          extra={<span className="v2-section-meta">{copy.sectionsMeta}</span>}
        />
        <div className="v2-about-columns">
          {COLUMNS.map((column, index) => (
            <Link
              key={column.key}
              href={`/archive?category=${column.key}`}
              className={`v2-about-column v2-about-column--${column.tone}`}
            >
              <span className="v3-about-col__top">
                <i aria-hidden="true" />
                {padIssueNumber(index + 1)} / {column.en}
              </span>
              <strong>{i18n.category(column.key)}</strong>
              <p>{copy.columns[column.key]}</p>
              <span className="v2-about-column__more">{copy.columnLink(i18n.category(column.key))} <ArrowRight /></span>
            </Link>
          ))}
        </div>
      </section>

      <section className="v2-about-card">
        <SectionHead title={copy.numbers} en="By the numbers" />
        <div className="v2-stat-row v3-about-stats">
          <div className="v2-stat-card">
            <strong>{copy.issueStat(padIssueNumber(issueCount))}</strong>
            <span>{copy.statIssues}</span>
          </div>
          <div className="v2-stat-card">
            <strong>{articleTotal}</strong>
            <span>{copy.statArticles}</span>
          </div>
          <div className="v2-stat-card">
            <strong>{skillCount}</strong>
            <span>{copy.statSkills}</span>
          </div>
          <div className="v2-stat-card">
            <strong>{copy.cadence}</strong>
            <span>{copy.cadenceLabel}</span>
          </div>
        </div>
      </section>

      <div className="v2-about-layout">
        <section className="v2-about-card">
          <SectionHead title={copy.sources} en="Sources" />
          <p className="v2-page-desc">
            {copy.sourcesIntro}
          </p>
          <table className="v2-source-grid v3-source-table">
            <thead>
              <tr>
                {copy.sourceHead.map((label) => (
                  <th scope="col" key={label}>
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {copy.sourceRows.map(([name, note], index) => (
                <tr className="v2-source-card" key={name}>
                  <td>{padIssueNumber(index + 1)}</td>
                  <td>{name}</td>
                  <td>{note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <aside className="v2-about-side">
          <section className="v2-side-card">
            <h2>{copy.publishing}</h2>
            <div className="v2-meta-list">
              {copy.publishingRows.map(([label, value]) => (
                <div key={label}>
                  <span>{label}</span>
                  <span>{value}</span>
                </div>
              ))}
            </div>
          </section>
          <section className="v2-side-card v3-about-feedback">
            <h2>{copy.feedback}</h2>
            <p className="v2-page-desc">
              {copy.feedbackIntro}
            </p>
            <Link href="/search" className="v2-about-feedback v3-text-link">
              <span>{copy.feedbackLink}&nbsp;<ArrowRight /></span>
            </Link>
            {latest ? (
              <Link href={`/weekly/${latest.id}`} className="v2-btn v2-btn--primary">
                {copy.latest(latestLabel)}
              </Link>
            ) : null}
            <Link href="/skills" className="v2-btn v2-btn--ghost">
              {copy.explore(skillCount)}
            </Link>
          </section>
        </aside>
      </div>

      <section className="v2-about-copyright">
        <h2>{copy.copyright}</h2>
        <p>
          {copy.copyrightBody}
        </p>
      </section>
    </div>
  );
}
