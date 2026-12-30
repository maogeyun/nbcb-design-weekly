import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { resolveLegacyMobilePath } from '@/lib/legacy-mobile-routes.mjs';

export function middleware(request: NextRequest) {
  const resolved = resolveLegacyMobilePath(request.nextUrl.pathname);
  if (!resolved) {
    return NextResponse.next();
  }

  const url = request.nextUrl.clone();
  url.pathname = resolved.target;
  if (!resolved.matched) {
    url.search = '';
  }
  return NextResponse.redirect(url, 301);
}

// 只接管已退役的 /m 路径，/admin/* 与 /api/* 不经过这里。
export const config = {
  matcher: ['/m', '/m/:path*'],
};
