'use client';

import { Suspense, useEffect, useRef } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { resolveBreadcrumbs } from '@/lib/breadcrumb-routes';
import { normalizePathname } from '@/lib/path';
import { useBreadcrumbContextPageData } from './BreadcrumbProvider';
import { SiteBreadcrumb } from './SiteBreadcrumb';

function isSkillDetailPath(pathname: string): boolean {
  return /^\/skills\/[^/]+$/.test(normalizePathname(pathname));
}

function BreadcrumbBarContent() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const pageData = useBreadcrumbContextPageData();
  const sticky = isSkillDetailPath(pathname);
  const barRef = useRef<HTMLDivElement>(null);

  const items = resolveBreadcrumbs({
    pathname,
    searchParams,
    pageData,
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
