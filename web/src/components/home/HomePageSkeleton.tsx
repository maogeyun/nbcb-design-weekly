'use client';

import { useI18n } from '@/components/providers/I18nProvider';

export function HomePageSkeleton() {
  const { t } = useI18n();
  return (
    <div className="v2-page">
      <div className="v2-loading">{t('正在加载本期周刊…')}</div>
    </div>
  );
}
