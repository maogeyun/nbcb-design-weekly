'use client';

import Link from 'next/link';
import { FormEvent, Suspense, useEffect, useRef, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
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

function HeaderSearchForm({
  inputRef,
  value,
  onChange,
  onSubmit,
  onClear,
}: {
  inputRef: React.RefObject<HTMLInputElement | null>;
  value: string;
  onChange: (value: string) => void;
  onSubmit: (event: FormEvent) => void;
  onClear: () => void;
}) {
  return (
    <form
      className={value ? 'pc-public-header__search is-filled' : 'pc-public-header__search'}
      onSubmit={onSubmit}
    >
      <SearchOutlined />
      <input
        ref={inputRef}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="搜索文章、期号或设计技能..."
        aria-label="搜索文章、期号或设计技能"
      />
      {value ? (
        <button
          type="button"
          className="pc-public-header__search-clear"
          aria-label="清空搜索"
          onClick={onClear}
        >
          ×
        </button>
      ) : (
        <kbd className="pc-public-header__search-kbd">⌘K</kbd>
      )}
    </form>
  );
}

function HeaderSearch({ path }: { path: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchPageQuery = path === '/search' ? (searchParams.get('q') ?? '') : null;
  const [headerQuery, setHeaderQuery] = useState(searchPageQuery ?? '');
  const [seenSearchQuery, setSeenSearchQuery] = useState<string | null>(searchPageQuery);

  if (searchPageQuery !== seenSearchQuery) {
    setSeenSearchQuery(searchPageQuery);
    if (searchPageQuery !== null) {
      setHeaderQuery(searchPageQuery);
    }
  }

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== 'k') {
        return;
      }
      event.preventDefault();
      searchInputRef.current?.focus();
      searchInputRef.current?.select();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleHeaderSearch = (event: FormEvent) => {
    event.preventDefault();
    const q = headerQuery.trim();
    router.push(q ? `/search?q=${encodeURIComponent(q)}` : '/search');
  };

  const clearHeaderSearch = () => {
    setHeaderQuery('');
    if (path === '/search') {
      router.push('/search');
    }
    searchInputRef.current?.focus();
  };

  return (
    <HeaderSearchForm
      inputRef={searchInputRef}
      value={headerQuery}
      onChange={setHeaderQuery}
      onSubmit={handleHeaderSearch}
      onClear={clearHeaderSearch}
    />
  );
}

function HeaderSearchFallback() {
  const router = useRouter();
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [headerQuery, setHeaderQuery] = useState('');

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== 'k') {
        return;
      }
      event.preventDefault();
      searchInputRef.current?.focus();
      searchInputRef.current?.select();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <HeaderSearchForm
      inputRef={searchInputRef}
      value={headerQuery}
      onChange={setHeaderQuery}
      onSubmit={(event) => {
        event.preventDefault();
        const q = headerQuery.trim();
        router.push(q ? `/search?q=${encodeURIComponent(q)}` : '/search');
      }}
      onClear={() => {
        setHeaderQuery('');
        searchInputRef.current?.focus();
      }}
    />
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const path = normalizePathname(pathname);
  const isAdmin = path.startsWith('/admin');

  const [latestIssueId, setLatestIssueId] = useState<string | null>(null);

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

  const fallbackKey = resolveNavKey(pathname, latestIssueId);
  const isHome = path === '/';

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
              <Suspense
                fallback={
                  <HeaderNav selectedKey={fallbackKey} />
                }
              >
                <HeaderNavWithSearchParams latestIssueId={latestIssueId} />
              </Suspense>
              <Suspense fallback={<HeaderSearchFallback />}>
                <HeaderSearch path={path} />
              </Suspense>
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
      </div>
    </BreadcrumbProvider>
  );
}
