'use client';

import { usePathname } from 'next/navigation';
import type { ShellStats } from '@/lib/v3-editorial';
import { AppShell } from './AppShell';

export function PublicShell({
  children,
  stats,
}: {
  children: React.ReactNode;
  stats: ShellStats;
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

  return <AppShell stats={stats}>{children}</AppShell>;
}
