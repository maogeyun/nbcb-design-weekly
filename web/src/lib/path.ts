/** 静态导出启用 trailingSlash，匹配前统一去掉尾斜杠。 */
export function normalizePathname(pathname: string): string {
  return pathname.replace(/\/+$/, '') || '/';
}
