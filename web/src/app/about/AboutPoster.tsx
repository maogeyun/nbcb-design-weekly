'use client';

import { OCTOPUS_PATH } from '@/components/v3/octopus-path';
import type { AboutCopy } from '@/lib/i18n/about';
import { padIssueNumber } from '@/lib/v2-content';

function PlusMarks() {
  return (
    <span className="v3-about-poster__plus" aria-hidden="true">
      <i />
      <i />
      <i />
      <i />
    </span>
  );
}

export function AboutPoster({
  copy,
  issueCount,
  articleTotal,
  skillCount,
}: {
  copy: AboutCopy;
  issueCount: number;
  articleTotal: number;
  skillCount: number;
}) {
  return (
    <div className="v3-about-poster-shell">
      <figure className="v3-about-poster" data-about-poster="">
        <div className="v3-about-poster__art">
          <span className="v3-about-poster__grid" aria-hidden="true" />
          <span className="v3-about-poster__slash" aria-hidden="true" />
          <span className="v3-about-poster__moyu" aria-hidden="true">
            MOYU
          </span>
          <PlusMarks />
          <span className="v3-about-poster__tape">{copy.posterTape}</span>
          <span className="v3-about-poster__mark">
            <svg
              className="v3-about-poster__octopus"
              viewBox="0 0 675.138 707.99"
              fill="#FFFFFF"
              aria-hidden="true"
              overflow="visible"
            >
              <path d={OCTOPUS_PATH} />
            </svg>
            <span className="v3-about-poster__sight" aria-hidden="true" />
          </span>
        </div>
        <div className="v3-about-poster__bento">
          <div className="v3-about-poster__skills">
            <strong data-about-skills="">{skillCount}</strong>
            <span>{copy.posterSkills}</span>
            <em>{copy.posterSkillsEn}</em>
            <small>{copy.posterDownload}</small>
          </div>
          <div className="v3-about-poster__stats">
            <div>
              <strong data-about-issues="">{padIssueNumber(issueCount)}</strong>
              <span>{copy.posterIssues}</span>
            </div>
            <div>
              <strong data-about-articles="">{articleTotal}</strong>
              <span>{copy.posterArticles}</span>
            </div>
          </div>
          <div className="v3-about-poster__langs">
            <div>
              <b>{copy.posterLangs}</b>
              <span>{copy.posterLangNote}</span>
              <em>{copy.posterEdition}</em>
            </div>
            <i>{copy.posterStamp}</i>
          </div>
        </div>
      </figure>
    </div>
  );
}
