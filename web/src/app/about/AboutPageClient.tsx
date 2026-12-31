'use client';

import { useI18n } from '@/components/providers/I18nProvider';
import { ArrowUpRight } from '@/components/v3/V3Arrows';
import { ABOUT_EMAIL } from '@/lib/i18n/about';
import { AboutCopyButton } from './AboutCopyButton';
import { AboutPoster } from './AboutPoster';

const MAILTO = `mailto:${ABOUT_EMAIL}`;

function SectionKicker({ index, title }: { index: string; title: string }) {
  const { locale } = useI18n();
  return (
    <h2 className="v3-about-kicker">
      <span>{index}</span>
      {locale === 'en' ? null : <em lang="en">{title}</em>}
    </h2>
  );
}

function InboxBar({
  label,
  sendMail,
  copyIdle,
  copiedLabel,
}: {
  label: string;
  sendMail: string;
  copyIdle: string;
  copiedLabel: string;
}) {
  return (
    <div className="v3-about-inbox" data-about-inbox="hero">
      <div className="v3-about-inbox__meta">
        <p className="v3-about-inbox__label">{label}</p>
        <a className="v3-about-inbox__email" href={MAILTO}>
          {ABOUT_EMAIL}
        </a>
      </div>
      <div className="v3-about-inbox__actions">
        <a className="v2-btn v3-btn-ink" href={MAILTO}>
          {sendMail}
          <ArrowUpRight />
        </a>
        <AboutCopyButton idle={copyIdle} copiedLabel={copiedLabel} />
      </div>
    </div>
  );
}

export function AboutPageClient({
  issueCount,
  articleTotal,
  skillCount,
}: {
  issueCount: number;
  articleTotal: number;
  skillCount: number;
}) {
  const copy = useI18n().about;
  const publishItems = copy.publishItems(skillCount);
  const scenes = copy.scenes.map((item) => ({
    ...item,
    desc: item.desc.replace('{n}', String(skillCount)),
  }));

  return (
    <div className="v2-page v3-about">
      <section className="v3-about-hero">
        <div className="v3-about-hero__copy">
          <p className="v3-about-hero__kicker">
            <i aria-hidden="true" />
            {copy.kicker}
          </p>
          <h1 className="v3-about-hero__title">
            <span>{copy.titleLead}</span>
            <span>{copy.titleTurn}</span>
          </h1>
          <p className="v3-about-hero__lead">{copy.lead}</p>
          <p className="v3-about-hero__lead">{copy.leadSkills(skillCount)}</p>
          <InboxBar
            label={copy.inboxLabel}
            sendMail={copy.sendMail}
            copyIdle={copy.copyEmail}
            copiedLabel={copy.copied}
          />
        </div>
        <AboutPoster copy={copy} issueCount={issueCount} articleTotal={articleTotal} skillCount={skillCount} />
      </section>

      <section className="v3-about-block">
        <SectionKicker index={copy.publishIndex} title={copy.publishTitle} />
        <div className="v3-about-publish">
          {publishItems.map((item, index) => (
            <article key={item.title}>
              <span>{String(index + 1).padStart(2, '0')}</span>
              <h3>{item.title}</h3>
              <p>{item.desc}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="v3-about-block v3-about-criteria">
        <SectionKicker index={copy.criteriaIndex} title={copy.criteriaTitle} />
        <ol className="v3-about-principles">
          {copy.criteria.map((item, index) => (
            <li key={item.title}>
              <span>{String(index + 1).padStart(2, '0')}</span>
              <div>
                <h3>{item.title}</h3>
                <p>{item.desc}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="v3-about-block">
        <SectionKicker index={copy.contactIndex} title={copy.contactTitle} />
        <div className="v3-about-contact">
          <div className="v3-about-contact__main">
            <p className="v3-about-inbox__label">{copy.inboxSectionLabel}</p>
            <i className="v3-about-contact__rule" aria-hidden="true" />
            <a className="v3-about-contact__email" href={MAILTO}>
              {ABOUT_EMAIL}
            </a>
            <p>{copy.contactBody}</p>
            <div className="v3-about-inbox__actions">
              <a className="v2-btn v3-btn-ink" href={MAILTO}>
                {copy.sendMail}
                <ArrowUpRight />
              </a>
              <AboutCopyButton idle={copy.copyEmailLong} copiedLabel={copy.copied} />
            </div>
          </div>
          <ol className="v3-about-scenes">
            {scenes.map((item, index) => (
              <li key={item.title}>
                <span>{String(index + 1).padStart(2, '0')}</span>
                <h3>{item.title}</h3>
                <p>{item.desc}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </div>
  );
}
