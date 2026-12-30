'use client';

import Link from 'next/link';
import { Breadcrumb } from 'antd';
import type { BreadcrumbItem } from '@/lib/breadcrumbs';

interface SiteBreadcrumbProps {
  items: BreadcrumbItem[];
}

export function SiteBreadcrumb({ items }: SiteBreadcrumbProps) {
  return (
    <span suppressHydrationWarning>
      <Breadcrumb
        className="pc-public-breadcrumb__nav"
        items={items.map((item) => ({
          title: item.href ? (
            <Link href={item.href} suppressHydrationWarning>{item.label}</Link>
          ) : (
            <span
              title={item.title}
              className="pc-public-breadcrumb__current"
              suppressHydrationWarning
            >
              {item.label}
            </span>
          ),
        }))}
      />
    </span>
  );
}
