'use client';

import { useI18n, useLocaleOverlay } from '@/components/providers/I18nProvider';
import { Suspense, useEffect, useRef, useState } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { localizeBreadcrumbData, resolveBreadcrumbs } from '@/lib/breadcrumb-routes';
import { normalizePathname } from '@/lib/path';
import { useBreadcrumbContextPageData } from './BreadcrumbProvider';
import { SiteBreadcrumb } from './SiteBreadcrumb';

function isSkillDetailPath(pathname: string): boolean {
  return /^\/skills\/[^/]+$/.test(normalizePathname(pathname));
}

/** 贴在吸顶面包屑底边上的阅读进度线。 */
function ReadingProgress() {
  const { t } = useI18n();
  const [percent, setPercent] = useState(0);

  useEffect(() => {
    const update = () => {
      const max = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
      setPercent(Math.round(Math.min(Math.max(window.scrollY / max, 0), 1) * 100));
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, []);

  return (
    <div
      className="v2-read-progress"
      role="progressbar"
      aria-label={t('阅读进度')}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
    >
      <span style={{ width: `${percent}%` }} />
    </div>
  );
}

function BreadcrumbBarContent() {
  const { locale } = useI18n();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const pageData = useBreadcrumbContextPageData();
  const sticky = isSkillDetailPath(pathname);
  const barRef = useRef<HTMLDivElement>(null);

  const overlay = useLocaleOverlay();
  const items = resolveBreadcrumbs({
    pathname,
    searchParams,
    pageData: localizeBreadcrumbData(pathname, pageData, overlay),
    locale,
  });
  const hasItems = Boolean(items && items.length > 0);

  useEffect(() => {
    const shell = document.querySelector('.pc-public-shell');
    const node = barRef.current;
    if (!(shell instanceof HTMLElement)) {
      return;
    }
    if (!sticky || !hasItems || !(node instanceof HTMLElement)) {
      shell.style.removeProperty('--pc-public-sticky-breadcrumb-height');
      return;
    }

    const update = () => {
      shell.style.setProperty(
        '--pc-public-sticky-breadcrumb-height',
        `${node.offsetHeight}px`,
      );
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(node);
    return () => {
      observer.disconnect();
      shell.style.removeProperty('--pc-public-sticky-breadcrumb-height');
    };
  }, [sticky, hasItems]);

  if (!items || items.length === 0) {
    return null;
  }

  return (
    <div
      ref={barRef}
      className={
        sticky
          ? 'pc-public-breadcrumb pc-public-breadcrumb--sticky'
          : 'pc-public-breadcrumb'
      }
    >
      <SiteBreadcrumb items={items} />
      {sticky ? <ReadingProgress /> : null}
    </div>
  );
}

export function BreadcrumbBar() {
  return (
    <Suspense fallback={null}>
      <BreadcrumbBarContent />
    </Suspense>
  );
}
