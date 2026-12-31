'use client';

import { useI18n } from '@/components/providers/I18nProvider';
import { isSpecialIssue, specialBadgeLabel } from '@/lib/v3-editorial';
import type { WeeklyIssue } from '@/types';

type SpecialBadgeVariant = 'home' | 'archive' | 'detail';

export function SpecialBadge({
  issue,
  variant,
  year,
}: {
  issue: Pick<WeeklyIssue, 'is_special' | 'special_badge'>;
  variant: SpecialBadgeVariant;
  /** 详情页角标使用的特刊目标年份 */
  year?: number;
}) {
  const i18n = useI18n();
  const { t } = i18n;
  if (!isSpecialIssue(issue)) return null;
  const label =
    variant === 'home'
      ? t('特刊')
      : variant === 'detail'
        ? `${year ?? 2027} ${specialBadgeLabel(issue, i18n.locale)}`
        : (specialBadgeLabel(issue, i18n.locale) ?? t('跨年特刊'));
  return <span className={`v3-special-mark v3-special-mark--${variant}`}>{label}</span>;
}
