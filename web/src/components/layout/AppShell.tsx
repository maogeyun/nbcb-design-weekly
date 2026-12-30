'use client';

import Link from 'next/link';
import { Suspense, useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { MobileTabBar } from './MobileTabBar';
import { PageFooter } from './PageFooter';
import { SiteBrandLogo } from './SiteBrandLogo';
import { BreadcrumbBar } from './BreadcrumbBar';
import { BreadcrumbProvider } from './BreadcrumbProvider';
import { SITE_NAME } from '@/lib/constants';
import { fetchLatestIssueId } from '@/lib/public-data-client';
import { resolveNavKey } from '@/lib/nav-active';
import { normalizePathname } from '@/lib/path';
import { CommandSearchPanel } from '@/components/search/CommandSearchPanel';
import { PublicToastProvider, PublicToastViewport } from '@/components/v2/PublicToast';
import { IconSearch } from '@/components/v2/PublicIcons';
import {
  getShortcutLabelServerSnapshot,
  getShortcutLabelSnapshot,
  subscribeShortcutLabel,
} from '@/lib/url-state';
import '@/app/pc-public-v2.css';

const NAV_ITEMS = [
  { key: '/weekly/current', label: '最新周刊' },
  { key: '/archive', label: '归档' },
  { key: '/skills', label: '技能' },
  { key: '/about', label: '关于' },
] as const;

function HeaderNav({
  selectedKey,
}: {
  selectedKey: ReturnType<typeof resolveNavKey>;
}) {
  return (
    <nav className="desktop-nav pc-public-header__nav" suppressHydrationWarning>
      {NAV_ITEMS.map((item) => {
        const isActive = item.key === selectedKey;
        const href = item.key === '/weekly/current' ? '/' : item.key;
        return (
          <Link
            key={item.key}
            href={href}
            className={isActive ? 'pc-public-nav-link is-active' : 'pc-public-nav-link'}
            aria-current={isActive ? 'page' : undefined}
            suppressHydrationWarning
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

function HeaderNavWithSearchParams({
  latestIssueId,
}: {
  latestIssueId: string | null;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const selectedKey = resolveNavKey(pathname, latestIssueId, {
    issueId: searchParams.get('issueId'),
    from: searchParams.get('from'),
    weeklyFrom: searchParams.get('weeklyFrom'),
  });
  return <HeaderNav selectedKey={selectedKey} />;
}

function HeaderSearchTrigger({
  shortcutLabel,
  onOpen,
}: {
  shortcutLabel: string;
  onOpen: () => void;
}) {
  return (
    <button
      type="button"
      className="pc-public-header__search"
      onClick={onOpen}
      aria-haspopup="dialog"
      aria-label="打开全站搜索"
    >
      <IconSearch size={15} />
      <span className="pc-public-header__search-placeholder">搜索文章、期号或设计技能...</span>
      <kbd className="pc-public-header__search-kbd">{shortcutLabel}</kbd>
    </button>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const path = normalizePathname(pathname);
  const isAdmin = path.startsWith('/admin');

  const [latestIssueId, setLatestIssueId] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [headerScrolled, setHeaderScrolled] = useState(false);
  const shortcutLabel = useSyncExternalStore(
    subscribeShortcutLabel,
    getShortcutLabelSnapshot,
    getShortcutLabelServerSnapshot,
  );
  const restoreFocusRef = useRef<HTMLElement | null>(null);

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

  const openSearch = useCallback(() => {
    restoreFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setSearchOpen(true);
  }, []);

  const closeSearch = useCallback(() => {
    setSearchOpen(false);
    const target = restoreFocusRef.current;
    restoreFocusRef.current = null;
    window.setTimeout(() => {
      target?.focus();
    }, 0);
  }, []);

  useEffect(() => {
    const onScroll = () => {
      setHeaderScrolled(window.scrollY > 8);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== 'k') {
        return;
      }
      event.preventDefault();
      if (searchOpen) {
        closeSearch();
        return;
      }
      openSearch();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [searchOpen, openSearch, closeSearch]);

  if (isAdmin) {
    return <>{children}</>;
  }

  const fallbackKey = resolveNavKey(pathname, latestIssueId);
  const isHome = path === '/';

  return (
    <BreadcrumbProvider>
      <PublicToastProvider>
        <div className="pc-public-shell">
          <div className="pc-public-shell__blobs" aria-hidden>
            <span className="pc-public-shell__blob pc-public-shell__blob--primary" />
            <span className="pc-public-shell__blob pc-public-shell__blob--secondary" />
            <span className="pc-public-shell__blob pc-public-shell__blob--primary-low" />
            <span className="pc-public-shell__blob pc-public-shell__blob--secondary-low" />
          </div>
          <div className="pc-public-shell__frame">
            <div className={`pc-public-header-wrap${headerScrolled ? ' is-scrolled' : ''}`}>
              <header className="pc-public-header">
                <Link
                  href="/"
                  aria-label={SITE_NAME}
                  className="pc-public-header__brand"
                  suppressHydrationWarning
                >
                  <SiteBrandLogo />
                </Link>
                <Suspense fallback={<HeaderNav selectedKey={fallbackKey} />}>
                  <HeaderNavWithSearchParams latestIssueId={latestIssueId} />
                </Suspense>
                <HeaderSearchTrigger shortcutLabel={shortcutLabel} onOpen={openSearch} />
              </header>
            </div>
            <main className="app-main-content pc-public-main">
              <div className="pc-public-main__inner">
                {!isHome && <BreadcrumbBar />}
                {children}
              </div>
            </main>
            <PageFooter />
            <MobileTabBar selectedKey={fallbackKey} />
          </div>
          <CommandSearchPanel
            key={searchOpen ? 'open' : 'closed'}
            open={searchOpen}
            onClose={closeSearch}
          />
          <PublicToastViewport />
        </div>
      </PublicToastProvider>
    </BreadcrumbProvider>
  );
}
