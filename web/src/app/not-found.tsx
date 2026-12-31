'use client';

import { useI18n } from '@/components/providers/I18nProvider';
import Link from 'next/link';

export default function NotFound() {
  const { t } = useI18n();
  return (
    <div className="v2-page">
      <section className="v2-empty">
        <h1 className="v2-page-title">{t('页面不存在')}</h1>
        <p className="v2-page-desc" style={{ marginBottom: 20 }}>
          {t('您访问的页面不存在或已下线')}
        </p>
        <div className="v2-home-hero__actions v3-actions v3-actions--center">
          <Link href="/" className="v2-btn v2-btn--primary">
            {t('回首页')}
          </Link>
          <Link href="/archive" className="v2-btn v2-btn--ghost">
            {t('查看归档')}
          </Link>
        </div>
      </section>
    </div>
  );
}
