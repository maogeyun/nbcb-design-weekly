import Link from 'next/link';
import { SITE_NAME } from '@/lib/constants';
import { BrandIcon } from '@/components/v3/PrintMarks';

export function PageFooter({
  issueCount,
  articleCount,
  skillCount,
  year,
}: {
  issueCount: number;
  articleCount: number;
  skillCount: number;
  year: string;
}) {
  return (
    <div className="pc-public-footer-wrap v3-container">
      <footer className="pc-public-footer v3-colophon">
        <Link href="/" className="v3-colophon__brand">
          <BrandIcon size={24} />
          <span>{SITE_NAME} · MOYU WEEKLY</span>
        </Link>
        <div className="pc-public-footer__links">
          <Link href="/about">关于</Link>
          <span className="v3-colophon__count">
            往期共 {issueCount} 期 / {articleCount} 篇 / {skillCount} 项技能
          </span>
        </div>
        <div className="pc-public-footer__meta">
          <span className="pc-public-footer__note">
            © {year} {SITE_NAME} · 本文由 AI 辅助摘要，请访问原文获取完整内容
          </span>
        </div>
      </footer>
    </div>
  );
}
