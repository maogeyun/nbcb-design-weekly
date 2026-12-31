import { isSpecialIssue, specialBadgeLabel } from '@/lib/v3-editorial';
import type { WeeklyIssue } from '@/types';

type SpecialBadgeVariant = 'home' | 'archive' | 'detail';

export function SpecialBadge({
  issue,
  variant,
}: {
  issue: Pick<WeeklyIssue, 'is_special' | 'special_badge'>;
  variant: SpecialBadgeVariant;
}) {
  if (!isSpecialIssue(issue)) return null;
  const label =
    variant === 'home'
      ? '特刊'
      : variant === 'detail'
        ? '2027 跨年特刊'
        : (specialBadgeLabel(issue) ?? '跨年特刊');
  return <span className={`v3-special-mark v3-special-mark--${variant}`}>{label}</span>;
}
