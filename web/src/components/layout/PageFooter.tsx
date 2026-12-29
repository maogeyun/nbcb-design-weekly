import Link from 'next/link';
import { toMobileHref } from '@/lib/app-link';
import { SiteBrandLogo } from './SiteBrandLogo';

export function PageFooter() {
  return (
    <div className="pc-public-footer-wrap">
      <footer className="pc-public-footer">
        <Link href="/" aria-label="宁波银行设计周刊" style={{ textDecoration: 'none' }}>
          <SiteBrandLogo height={26} />
        </Link>
        <div className="pc-public-footer__meta">
          <Link href="/about">关于</Link>
          {' · '}
          <Link href={toMobileHref('/')}>移动版</Link>
          {' · '}
          本文由 AI 辅助摘要，请访问原文获取完整内容
          {' · '}
          © 宁波银行 UED
        </div>
      </footer>
    </div>
  );
}
