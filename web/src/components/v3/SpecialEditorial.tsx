'use client';

import { localizeChapterTitle } from '@/lib/i18n/banner';
import { useI18n } from '@/components/providers/I18nProvider';
import { Fragment, useId, useState, type ReactNode } from 'react';
import Link from 'next/link';
import type {
  EditorialNotes,
  EditorialRetrospective,
  EditorialRetrospectiveThread,
  EditorialSkillRef,
  EditorialSourceLink,
} from '@/types';
import { buildAppHref } from '@/lib/app-link';
import { RegisterMarks } from '@/components/v3/PrintMarks';
import { ArrowDown, ArrowRight, ArrowUp } from '@/components/v3/V3Arrows';

const MARKDOWN_LINK = /\[([^\]]+)\]\(([^)\s]+)\)/g;

const pastArticleHref = (href: string) => buildAppHref(href, { from: 'archive' });

/** 把原稿里的 Markdown 链接换成站内文章链接，其余文字原样输出。 */
function renderSourceBody(body: string, links: EditorialSourceLink[]): ReactNode[] {
  const targets = new Map(links.map((link) => [link.original_url, link.href]));
  const nodes: ReactNode[] = [];
  let cursor = 0;
  for (const match of body.matchAll(MARKDOWN_LINK)) {
    const [raw, label, url] = match;
    const start = match.index ?? 0;
    const href = targets.get(url);
    nodes.push(<Fragment key={`t${start}`}>{body.slice(cursor, start)}</Fragment>);
    nodes.push(
      href ? (
        <Link key={`l${start}`} href={pastArticleHref(href)}>
          {label}
        </Link>
      ) : (
        <Fragment key={`l${start}`}>{label}</Fragment>
      ),
    );
    cursor = start + raw.length;
  }
  nodes.push(<Fragment key="tail">{body.slice(cursor)}</Fragment>);
  return nodes;
}

function ThreadCard({ thread }: { thread: EditorialRetrospectiveThread }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const bodyId = useId();
  const sourceLinks = thread.source_links ?? [];

  return (
    <article className={`v3-thread${open ? ' is-open' : ''}`}>
      <p className="v3-thread__code">{thread.code}</p>
      <h3>{thread.title}</h3>
      {open ? null : (
        <>
          <p className="v3-thread__summary">{thread.summary}</p>
          <div className="v3-thread__links">
            {thread.links.map((link) => (
              <Link key={link.href} href={pastArticleHref(link.href)} className="v3-thread__chip">
                {link.label}
                <ArrowRight />
              </Link>
            ))}
          </div>
        </>
      )}
      {thread.body ? (
        <>
          <p id={bodyId} className="v3-thread__body" hidden={!open}>
            {renderSourceBody(thread.body, sourceLinks)}
          </p>
          <button
            type="button"
            className="v3-text-link v3-thread__toggle"
            aria-expanded={open}
            aria-controls={bodyId}
            onClick={() => setOpen((value) => !value)}
          >
            {open
              ? t('收起全文')
              : sourceLinks.length > 0
                ? t('展开全文 · {n} 篇往期文章', { n: sourceLinks.length })
                : t('展开全文')}
            {open ? <ArrowUp /> : <ArrowDown />}
          </button>
        </>
      ) : null}
    </article>
  );
}

export function SpecialRetrospective({
  data,
  id,
}: {
  data: EditorialRetrospective;
  id?: string;
}) {
  const { t, locale } = useI18n();
  return (
    <section id={id} className="v3-review" aria-labelledby="special-retrospective">
      <header className="v3-review__head">
        <p className="v3-review__kicker">{data.kicker}</p>
        <h2 id="special-retrospective">{localizeChapterTitle(data.title, locale)}</h2>
        <p className="v3-review__intro">{data.intro}</p>
      </header>
      <div className="v3-review__grid">
        <div className="v3-review__table">
          <div className="v3-review__thead" aria-hidden="true">
            <span>{t('期号')}</span>
            <strong>{t('主题句')}</strong>
            <span>{t('入口')}</span>
          </div>
          <ol>
            {data.issues.map((issue) => (
              <li key={issue.issue_id}>
                <Link
                  href={buildAppHref(`/weekly/${issue.issue_id}`, { from: 'archive' })}
                  className="v3-review__row"
                >
                  <span className="v3-review__no">{issue.number}</span>
                  <strong>{issue.theme}</strong>
                  <span className="v3-review__go">
                    {t('查看')} <ArrowRight />
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </div>
        <div className="v3-review__threads">
          {data.threads_intro ? <p className="v3-review__threads-intro">{data.threads_intro}</p> : null}
          {data.threads.map((thread) => (
            <ThreadCard key={thread.code} thread={thread} />
          ))}
        </div>
      </div>
    </section>
  );
}

function SkillLinks({ skills }: { skills: EditorialSkillRef[] }) {
  const { t } = useI18n();
  if (skills.length === 0) return null;
  return (
    <div className="v3-notes__skills">
      {skills.map((skill) => (
        <Link key={skill.id} href={`/skills/${skill.id}/`} className="v3-notes__skill">
          {t('对照技能「{label}」', { label: skill.label })}
          <ArrowRight />
        </Link>
      ))}
    </div>
  );
}

export function SpecialNotes({ data, id }: { data: EditorialNotes; id?: string }) {
  const { t, locale } = useI18n();
  return (
    <section id={id} className="v3-notes" aria-labelledby="special-notes">
      <div className="v3-notes__sheet">
        <div className="v3-notes__inner">
          <RegisterMarks />
          <header className="v3-notes__head">
            <p className="v3-review__kicker">{data.kicker}</p>
            <h2 id="special-notes">{localizeChapterTitle(data.title, locale)}</h2>
            <p className="v3-review__intro">{data.intro}</p>
          </header>
          <ol className="v3-notes__grid">
            {data.questions.map((question, index) => (
              <li key={question.title} className="v3-notes__card">
                <span className="v3-notes__q">Q{index + 1}</span>
                <strong>{question.title}</strong>
                <p>{question.body}</p>
                <SkillLinks skills={question.skills ?? []} />
              </li>
            ))}
          </ol>
          {data.extra_skills?.map((group) => (
            <div key={group.title} className="v3-notes__extra">
              <strong>{group.title}</strong>
              <SkillLinks skills={group.skills ?? []} />
            </div>
          ))}
        </div>
        <div className="v3-notes__bar">
          <p>{data.footer}</p>
          <Link href="/skills/" className="v3-notes__cta">
            {t('进入 138 项设计技能库')}
            <ArrowRight />
          </Link>
        </div>
      </div>
    </section>
  );
}
