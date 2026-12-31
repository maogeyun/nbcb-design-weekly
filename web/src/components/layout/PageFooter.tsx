'use client';

import { useI18n } from '@/components/providers/I18nProvider';
import Link from 'next/link';
import { BrandIcon } from '@/components/v3/PrintMarks';
import { ABOUT_EMAIL } from '@/lib/i18n/about';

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
  const { t, siteName } = useI18n();
  return (
    <div className="pc-public-footer-wrap v3-container">
      <footer className="pc-public-footer v3-colophon">
        <Link href="/" className="v3-colophon__brand">
          <BrandIcon size={24} />
          <span>{t('摸鱼周刊 · MOYU WEEKLY')}</span>
        </Link>
        <div className="pc-public-footer__links">
          <Link href="/about">{t('关于')}</Link>
          <span className="v3-colophon__count">
            {t('往期共 {issues} 期 / {articles} 篇 / {skills} 项技能', {
              issues: issueCount,
              articles: articleCount,
              skills: skillCount,
            })}
          </span>
        </div>
        <div className="pc-public-footer__meta">
          <a className="v3-colophon__mail" href={`mailto:${ABOUT_EMAIL}`}>
            {ABOUT_EMAIL}
          </a>
          <span className="pc-public-footer__note">
            {t('© {year} {site} · 本文由 AI 辅助摘要，请访问原文获取完整内容', { year, site: siteName })}
          </span>
        </div>
      </footer>
    </div>
  );
}
