'use client';

import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="v2-page">
      <section className="v2-glass-2 v2-empty" style={{ borderRadius: 24 }}>
        <h1 className="v2-page-title">页面不存在</h1>
        <p className="v2-page-desc" style={{ marginBottom: 20 }}>
          您访问的页面不存在或已下线
        </p>
        <div className="v2-home-hero__actions" style={{ justifyContent: 'center' }}>
          <Link href="/" className="v2-btn v2-btn--primary">
            回首页
          </Link>
          <Link href="/archive" className="v2-btn v2-btn--ghost">
            查看归档
          </Link>
        </div>
      </section>
    </div>
  );
}
