'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  AppstoreOutlined,
  ArrowLeftOutlined,
  BookOutlined,
  InboxOutlined,
  ThunderboltOutlined,
} from '@ant-design/icons';
import { SiteBrandLogo } from '@/components/layout/SiteBrandLogo';
import { normalizePathname } from '@/lib/path';

const ADMIN_NAV = [
  { href: '/admin', label: '概览', icon: AppstoreOutlined },
  { href: '/admin/candidates', label: '候选池', icon: InboxOutlined },
  { href: '/admin/issues', label: '周刊列表', icon: BookOutlined },
  { href: '/admin/skills', label: '技能管理', icon: ThunderboltOutlined },
] as const;

export function AdminShell({ children }: { children: React.ReactNode }) {
  const path = normalizePathname(usePathname());

  if (path === '/admin/login') {
    return <>{children}</>;
  }

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <Link href="/admin" className="admin-sidebar__brand">
          <SiteBrandLogo variant="admin" />
        </Link>
        <nav className="admin-sidebar__nav" aria-label="管理台导航">
          {ADMIN_NAV.map(({ href, label, icon: Icon }) => {
            const active =
              href === '/admin' ? path === href : path === href || path.startsWith(`${href}/`);
            return (
              <Link
                key={href}
                href={href}
                className={active ? 'admin-sidebar__link is-active' : 'admin-sidebar__link'}
                aria-current={active ? 'page' : undefined}
              >
                <Icon aria-hidden />
                {label}
              </Link>
            );
          })}
        </nav>
        <Link href="/" className="admin-sidebar__link admin-sidebar__back">
          <ArrowLeftOutlined aria-hidden />
          返回前台
        </Link>
      </aside>
      <main className="admin-shell__main">{children}</main>
    </div>
  );
}
