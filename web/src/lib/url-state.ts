import { preserveLocaleQuery } from '@/lib/i18n/locale';

/** 仅在客户端事件 / effect 中调用，避免静态导出 hydration mismatch。 */

const searchListeners = new Set<() => void>();

export function readWindowSearchParams(): URLSearchParams {
  return new URLSearchParams(window.location.search);
}

export function getWindowSearchSnapshot(): string {
  return window.location.search;
}

export function getServerSearchSnapshot(): string {
  return '';
}

export function subscribeWindowSearch(onStoreChange: () => void): () => void {
  searchListeners.add(onStoreChange);
  window.addEventListener('popstate', onStoreChange);
  return () => {
    searchListeners.delete(onStoreChange);
    window.removeEventListener('popstate', onStoreChange);
  };
}

export function replaceWindowSearch(params: URLSearchParams): void {
  const query = preserveLocaleQuery(params, window.location.search).toString();
  const next = query
    ? `${window.location.pathname}?${query}`
    : window.location.pathname;
  window.history.replaceState(window.history.state, '', next);
  searchListeners.forEach((listener) => listener());
}

export function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function isApplePlatform(): boolean {
  const platform = navigator.platform ?? '';
  const ua = navigator.userAgent ?? '';
  return /Mac|iPhone|iPad|iPod/i.test(platform) || /Mac OS|Macintosh/i.test(ua);
}

export function getShortcutLabelSnapshot(): string {
  return isApplePlatform() ? '⌘K' : 'Ctrl K';
}

export function getShortcutLabelServerSnapshot(): string {
  return '⌘K';
}

export function subscribeShortcutLabel(): () => void {
  return () => undefined;
}
