'use client';

import { I18nProvider } from '@/components/providers/I18nProvider';
import { usePathname } from 'next/navigation';
import { OG_WECHAT_SRC } from '@/lib/seo';
import type { ShellStats } from '@/lib/v3-editorial';
import { AppShell } from './AppShell';

export function PublicShell({
  children,
  stats,
  overlays,
}: {
  children: React.ReactNode;
  stats: ShellStats;
  overlays?: string[];
}) {
  const pathname = usePathname();

  if (pathname.startsWith('/admin')) {
    return (
      <>
        {/* 后台沿用原有字体；公开站只使用本地字体栈。 */}
        {process.env.NEXT_PUBLIC_STATIC_EXPORT !== '1' ? (
          <link
            href="https://fonts.googleapis.com/css2?family=Noto+Sans+SC:wght@400;500;600;700&display=swap"
            rel="stylesheet"
            precedence="default"
          />
        ) : null}
        {children}
      </>
    );
  }

  return (
    <>
      {/* 微信抓取默认首图兜底：仅公开页，不含 /admin。 */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={OG_WECHAT_SRC}
        width={300}
        height={300}
        alt=""
        aria-hidden="true"
        loading="eager"
        decoding="async"
        className="wechat-share-thumb"
      />
      <I18nProvider overlays={overlays}>
        <AppShell stats={stats}>{children}</AppShell>
      </I18nProvider>
    </>
  );
}
