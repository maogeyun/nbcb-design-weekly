'use client';

import { useI18n } from '@/components/providers/I18nProvider';
import Link from 'next/link';
import type { BreadcrumbItem } from '@/lib/breadcrumbs';

interface SiteBreadcrumbProps {
  items: BreadcrumbItem[];
}

export function SiteBreadcrumb({ items }: SiteBreadcrumbProps) {
  const { t } = useI18n();
  return (
    <nav className="pc-public-breadcrumb__nav" aria-label={t('面包屑')} suppressHydrationWarning>
      <ol>
        {items.map((item, index) => (
          <li key={`${item.label}-${index}`}>
            {index > 0 ? (
              <span className="v3-crumb-sep" aria-hidden="true">
                /
              </span>
            ) : null}
            {item.href ? (
              <Link href={item.href} suppressHydrationWarning>
                {item.label}
              </Link>
            ) : (
              <span
                title={item.title}
                className="pc-public-breadcrumb__current"
                aria-current={index === items.length - 1 ? 'page' : undefined}
                suppressHydrationWarning
              >
                {item.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
