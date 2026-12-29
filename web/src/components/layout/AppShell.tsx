'use client';

import Link from 'next/link';
import { FormEvent, useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { SearchOutlined } from '@ant-design/icons';
import { MobileTabBar } from './MobileTabBar';
import { PageFooter } from './PageFooter';
import { SiteBrandLogo } from './SiteBrandLogo';
import { BreadcrumbBar } from './BreadcrumbBar';
import { BreadcrumbProvider } from './BreadcrumbProvider';
import { fetchLatestIssueId } from '@/lib/public-data-client';
import { resolveNavKey } from '@/lib/nav-active';
import { normalizePathname } from '@/lib/path';
import '@/app/pc-public-v2.css';

const NAV_ITEMS = [
  { key: '/weekly/current', label: '最新周刊' },
  { key: '/archive', label: '归档' },
  { key: '/search', label: '搜索' },
  { key: '/skills', label: '技能' },
  { key: '/about', label: '关于' },
] as const;

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const path = normalizePathname(pathname);
  const isAdmin = path.startsWith('/admin');

  const [latestIssueId, setLatestIssueId] = useState<string | null>(null);
  const [headerQuery, setHeaderQuery] = useState('');

  useEffect(() => {
    let cancelled = false;
    fetchLatestIssueId()
      .then((id) => {
        if (cancelled) return;
        if (id && typeof id === 'string') {
          setLatestIssueId(id);
          try {
            localStorage.setItem('latestIssueId', id);
          } catch {
            // ignore quota / private mode
          }
        }
      })
      .catch(() => {
        // ignore fetch errors; keep cached value if any
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (isAdmin) {
    return <>{children}</>;
  }

  const selectedKey = resolveNavKey(pathname, latestIssueId);
  const isHome = path === '/';

  const handleHeaderSearch = (event: FormEvent) => {
    event.preventDefault();
    const q = headerQuery.trim();
    router.push(q ? `/search?q=${encodeURIComponent(q)}` : '/search');
  };

  return (
    <BreadcrumbProvider>
      <div className="pc-public-shell">
        <div className="pc-public-shell__blobs" aria-hidden>
          <span className="pc-public-shell__blob pc-public-shell__blob--peach" />
          <span className="pc-public-shell__blob pc-public-shell__blob--lilac" />
          <span className="pc-public-shell__blob pc-public-shell__blob--mint" />
          <span className="pc-public-shell__blob pc-public-shell__blob--sand" />
        </div>
        <div className="pc-public-shell__frame">
          <div className="pc-public-header-wrap">
            <header className="pc-public-header">
              <Link
                href="/"
                aria-label="宁波银行设计周刊"
                className="pc-public-header__brand"
                suppressHydrationWarning
              >
                <SiteBrandLogo height={30} />
              </Link>
              <nav className="desktop-nav pc-public-header__nav" suppressHydrationWarning>
                {NAV_ITEMS.map((item) => {
                  const isActive = item.key === selectedKey;
                  const href = item.key === '/weekly/current' ? '/' : item.key;
                  return (
                    <Link
                      key={item.key}
                      href={href}
                      className={isActive ? 'pc-public-nav-link is-active' : 'pc-public-nav-link'}
                      suppressHydrationWarning
                    >
                      {item.label}
                    </Link>
                  );
                })}
              </nav>
              <form className="pc-public-header__search" onSubmit={handleHeaderSearch}>
                <SearchOutlined />
                <input
                  value={headerQuery}
                  onChange={(event) => setHeaderQuery(event.target.value)}
                  placeholder="搜索文章或设计技能..."
                  aria-label="搜索文章或设计技能"
                />
              </form>
            </header>
          </div>
          <main className="app-main-content pc-public-main">
            <div className="pc-public-main__inner">
              {!isHome && <BreadcrumbBar />}
              {children}
            </div>
          </main>
          <PageFooter />
          <MobileTabBar selectedKey={selectedKey} />
        </div>
      </div>
    </BreadcrumbProvider>
  );
}
