import Image from 'next/image';
import { SITE_NAME } from '@/lib/constants';

const ICON_SIZE = {
  header: 32,
  footer: 26,
  admin: 28,
  login: 48,
} as const;

export type SiteBrandVariant = keyof typeof ICON_SIZE;

export function SiteBrandLogo({ variant = 'header' }: { variant?: SiteBrandVariant }) {
  const size = ICON_SIZE[variant];

  return (
    <span className={`site-brand site-brand--${variant}`}>
      <Image
        src="/brand/moyu-weekly-icon.svg"
        alt=""
        width={size}
        height={size}
        priority
        unoptimized
        className="site-brand-logo"
      />
      <span className="site-brand__name">{SITE_NAME}</span>
      {variant === 'admin' ? <span className="site-brand__badge">管理台</span> : null}
    </span>
  );
}
