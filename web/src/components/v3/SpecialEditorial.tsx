import Link from 'next/link';
import type { EditorialNotes, EditorialRetrospective } from '@/types';
import { RegisterMarks } from '@/components/v3/PrintMarks';
import { ArrowRight } from '@/components/v3/V3Arrows';

export function SpecialRetrospective({
  data,
}: {
  data: EditorialRetrospective;
}) {
  return (
    <section className="v3-review" aria-labelledby="special-retrospective">
      <header className="v3-review__head">
        <p className="v3-review__kicker">{data.kicker}</p>
        <h2 id="special-retrospective">{data.title}</h2>
        <p className="v3-review__intro">{data.intro}</p>
      </header>
      <div className="v3-review__grid">
        <div className="v3-review__table">
          <div className="v3-review__thead" aria-hidden="true">
            <span>期号</span>
            <strong>主题句</strong>
            <span>入口</span>
          </div>
          <ol>
            {data.issues.map((issue) => (
              <li key={issue.issue_id}>
                <Link href={`/weekly/${issue.issue_id}/`} className="v3-review__row">
                  <span className="v3-review__no">{issue.number}</span>
                  <strong>{issue.theme}</strong>
                  <span className="v3-review__go">
                    查看 <ArrowRight />
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </div>
        <div className="v3-review__threads">
          {data.threads.map((thread) => (
            <article key={thread.code} className="v3-thread">
              <p className="v3-thread__code">{thread.code}</p>
              <h3>{thread.title}</h3>
              <p className="v3-thread__summary">{thread.summary}</p>
              <div className="v3-thread__links">
                {thread.links.map((link) => (
                  <Link key={link.href} href={link.href} className="v3-thread__chip">
                    {link.label}
                    <ArrowRight />
                  </Link>
                ))}
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export function SpecialNotes({ data }: { data: EditorialNotes }) {
  return (
    <section className="v3-notes" aria-labelledby="special-notes">
      <div className="v3-notes__sheet">
        <RegisterMarks />
        <span className="v3-notes__crop" aria-hidden="true" />
        <header className="v3-notes__head">
          <p className="v3-review__kicker">{data.kicker}</p>
          <h2 id="special-notes">{data.title}</h2>
          <p className="v3-review__intro">{data.intro}</p>
        </header>
        <ol className="v3-notes__grid">
          {data.questions.map((question, index) => (
            <li key={question.title} className="v3-notes__card">
              <span className="v3-notes__q">Q{index + 1}</span>
              <strong>{question.title}</strong>
              <p>{question.body}</p>
              <Link href={`/skills/${question.skill_id}/`} className="v3-notes__skill">
                对照技能「{question.skill_label}」
                <ArrowRight />
              </Link>
            </li>
          ))}
        </ol>
        <div className="v3-notes__bar">
          <p>{data.footer}</p>
          <Link href="/skills/" className="v3-notes__cta">
            进入 138 项设计技能库
            <ArrowRight />
          </Link>
        </div>
      </div>
    </section>
  );
}
