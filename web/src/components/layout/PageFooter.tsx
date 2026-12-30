import Link from 'next/link';
import { SITE_NAME } from '@/lib/constants';
import { SiteBrandLogo } from './SiteBrandLogo';

export function PageFooter() {
  return (
    <div className="pc-public-footer-wrap">
      <footer className="pc-public-footer">
        <Link href="/" aria-label={SITE_NAME} style={{ textDecoration: 'none' }}>
          <SiteBrandLogo variant="footer" />
        </Link>
        <div className="pc-public-footer__meta">
          <span className="pc-public-footer__links">
            <Link href="/about">关于</Link>
          </span>
          <span className="pc-public-footer__sep">{' · '}</span>
          <span className="pc-public-footer__note">
            <span>本文由 AI 辅助摘要，请访问原文获取完整内容</span>
            <span className="pc-public-footer__sep">{' · '}</span>
            <span>© {SITE_NAME}</span>
          </span>
        </div>
      </footer>
    </div>
  );
}
