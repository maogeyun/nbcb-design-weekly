'use client';

import { LocaleSwitcher } from './LocaleSwitcher';
import { useI18n } from '@/components/providers/I18nProvider';
import Link from 'next/link';
import { Suspense, useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { MobileTabBar } from './MobileTabBar';
import { PageFooter } from './PageFooter';
import { BreadcrumbBar } from './BreadcrumbBar';
import { BreadcrumbProvider, useBreadcrumbContextPageData } from './BreadcrumbProvider';
import { fetchLatestIssueId } from '@/lib/public-data-client';
import { resolveNavKey } from '@/lib/nav-active';
import { normalizePathname } from '@/lib/path';
import { pad2, type ShellIssue, type ShellStats } from '@/lib/v3-editorial';
import { CommandSearchPanel } from '@/components/search/CommandSearchPanel';
import { PublicToastProvider, PublicToastViewport } from '@/components/v2/PublicToast';
import { IconSearch } from '@/components/v2/PublicIcons';
import { BrandIcon, PaperGrain } from '@/components/v3/PrintMarks';
import { SpineBadgeStamp } from '@/components/v3/SpineBadgeStamp';
import {
  getShortcutLabelServerSnapshot,
  getShortcutLabelSnapshot,
  subscribeShortcutLabel,
} from '@/lib/url-state';

const NAV_ITEMS = [
  { key: '/weekly/current', label: '最新周刊' },
  { key: '/archive', label: '归档' },
  { key: '/skills', label: '技能库' },
  { key: '/about', label: '关于' },
] as const;

function HeaderNav({
  selectedKey,
  skillCount,
}: {
  selectedKey: ReturnType<typeof resolveNavKey>;
  skillCount: number;
}) {
  const { t } = useI18n();
  return (
    <nav className="pc-public-header__nav" aria-label={t('主导航')} suppressHydrationWarning>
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
            {item.key === '/skills' ? `${t(item.label)}(${skillCount})` : t(item.label)}
          </Link>
        );
      })}
    </nav>
  );
}

function HeaderNavWithSearchParams({
  latestIssueId,
  skillCount,
}: {
  latestIssueId: string | null;
  skillCount: number;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const selectedKey = resolveNavKey(pathname, latestIssueId, {
    issueId: searchParams.get('issueId'),
    from: searchParams.get('from'),
    weeklyFrom: searchParams.get('weeklyFrom'),
  });
  return <HeaderNav selectedKey={selectedKey} skillCount={skillCount} />;
}

function useCurrentIssue(stats: ShellStats, path: string): ShellIssue | null {
  const pageData = useBreadcrumbContextPageData();
  const routeId = path.match(/^\/weekly\/([^/]+)$/)?.[1];
  const id = routeId ?? (path.startsWith('/article/') ? pageData?.issueId : undefined);
  return stats.issues.find((issue) => issue.id === id) ?? stats.latest;
}

function Spine({
  stats,
  path,
  onOpenSearch,
}: {
  stats: ShellStats;
  path: string;
  onOpenSearch: () => void;
}) {
  const { t } = useI18n();
  const issue = useCurrentIssue(stats, path);
  const pageIssueId = useBreadcrumbContextPageData()?.issueId;
  // 文章所属期次在挂载后才确定，此前不套用最新一期的徽章。
  const badgeVariant =
    path.startsWith('/article/') && issue?.id !== pageIssueId ? undefined : issue?.badgeVariant;
  const number = issue ? (issue.special ? 'SP' : pad2(issue.number)) : '';
  return (
    <aside className="v3-spine" aria-label={t('书脊')}>
      <span
        className={`v3-spine__number${issue?.special ? ' v3-spine__number--special' : ''}`}
        aria-hidden="true"
      >
        {number}
      </span>
      <i className="v3-spine__staple v3-spine__staple--top" aria-hidden="true" />
      <span className="v3-spine__text" aria-hidden="true">
        {issue
          ? issue.special
            ? `SPECIAL ED. · MOYU WEEKLY · 2027`
            : `ISSUE NO.${number} · MOYU WEEKLY · ${issue.year}`
          : 'MOYU WEEKLY'}
      </span>
      <i className="v3-spine__staple v3-spine__staple--bottom" aria-hidden="true" />
      <SpineBadgeStamp
        path={path}
        issue={issue}
        issueBadge={badgeVariant}
        issueCount={stats.issueCount}
        onOpenSearch={onOpenSearch}
      />
    </aside>
  );
}

function HeaderIssue({ stats, path }: { stats: ShellStats; path: string }) {
  const issue = useCurrentIssue(stats, path);
  if (!issue) return null;
  return (
    <span className="v3-header__issue">{issue.special ? 'SP' : `NO.${pad2(issue.number)}`}</span>
  );
}

export function AppShell({
  children,
  stats,
}: {
  children: React.ReactNode;
  stats: ShellStats;
}) {
  const { t, locale, siteName } = useI18n();
  const pathname = usePathname();
  const path = normalizePathname(pathname);
  const isAdmin = path.startsWith('/admin');

  const [latestIssueId, setLatestIssueId] = useState<string | null>(stats.latest?.id ?? null);
  const [searchOpen, setSearchOpen] = useState(false);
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
        <div className={`pc-public-shell v3-shell${isHome ? ' v3-shell--home' : ''}`} data-locale={locale}>
          <PaperGrain />
          <Spine stats={stats} path={path} onOpenSearch={openSearch} />
          <div className="pc-public-shell__frame v3-main">
            <div className="v3-binding" aria-hidden="true" />
            <div className="pc-public-header-wrap">
              <div className="v3-container">
                <header className="pc-public-header">
                  <Link
                    href="/"
                    aria-label={siteName}
                    className="pc-public-header__brand"
                    suppressHydrationWarning
                  >
                    <BrandIcon size={36} />
                    <span className="v3-brand-name">{siteName}</span>
                    {locale === 'en' ? null : (
                      <span className="v3-brand-en" aria-hidden="true">
                        MOYU
                        <br />
                        WEEKLY
                      </span>
                    )}
                  </Link>
                  <div className="v3-header__side">
                    <Suspense
                      fallback={<HeaderNav selectedKey={fallbackKey} skillCount={stats.skillCount} />}
                    >
                      <HeaderNavWithSearchParams
                        latestIssueId={latestIssueId}
                        skillCount={stats.skillCount}
                      />
                    </Suspense>
                    <span className="v3-header__divider" aria-hidden="true" />
                    <HeaderIssue stats={stats} path={path} />
                    <button
                      type="button"
                      className="pc-public-header__search"
                      onClick={openSearch}
                      aria-haspopup="dialog"
                      aria-label={t('打开全站搜索')}
                    >
                      <IconSearch size={18} />
                      <span className="pc-public-header__search-placeholder">{t('搜索')}</span>
                      <kbd className="pc-public-header__search-kbd">{shortcutLabel}</kbd>
                    </button>
                    <LocaleSwitcher />
                  </div>
                </header>
              </div>
            </div>
            <main className="pc-public-main">
              <div className="pc-public-main__inner v3-container">
                {!isHome && <BreadcrumbBar />}
                {children}
              </div>
            </main>
            <PageFooter
              issueCount={stats.issueCount}
              articleCount={stats.articleCount}
              skillCount={stats.skillCount}
              year={stats.latest?.year ?? '2026'}
            />
          </div>
          <MobileTabBar selectedKey={fallbackKey} />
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
