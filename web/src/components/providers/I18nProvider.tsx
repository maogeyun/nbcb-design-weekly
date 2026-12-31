'use client';

import { createContext, useContext, useEffect, useMemo, useSyncExternalStore, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import type { Article, Skill, WeeklyIssue } from '@/types';
import {
  DEFAULT_LOCALE,
  HTML_LANG,
  LOCALE_STORAGE_KEY,
  parseLocale,
  readLocaleQuery,
  resolveLocale,
  syncLocaleQuery,
  withLocaleQuery,
  type Locale,
} from '@/lib/i18n/locale';
import { DEFAULT_EN_OVERLAY } from '@/lib/i18n/default-en-overlay';
import type { ZhDocumentTitles } from '@/lib/i18n/zh-document-titles';
import {
  EMPTY_OVERLAY,
  localizeArticle,
  localizeArticles,
  localizeIssue,
  localizeIssues,
  localizeSkill,
  localizeSkills,
  overlayLoader,
  type LocaleOverlay,
} from '@/lib/i18n/overlay';
import { getI18n, localizeDocumentTitle, type I18n } from '@/lib/i18n/translate';
import { normalizePathname } from '@/lib/path';

interface LocaleState {
  locale: Locale;
  overlay: LocaleOverlay;
}

const SERVER_STATE: LocaleState = { locale: 'en', overlay: DEFAULT_EN_OVERLAY };
const ADMIN_STATE: LocaleState = { locale: 'zh', overlay: EMPTY_OVERLAY };
const EMPTY_ZH_TITLES: ZhDocumentTitles = { issues: {}, articles: {}, skills: {} };

let state: LocaleState = SERVER_STATE;
let initialized = false;
/** 访客带着 ?lang= 进入时，站内跳转后继续保留。 */
let keepQuery = false;
let chosen = false;
let zhTitles: ZhDocumentTitles = EMPTY_ZH_TITLES;
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

const getSnapshot = () => state;
const getServerSnapshot = () => SERVER_STATE;
const getAdminSnapshot = () => ADMIN_STATE;

function setState(next: LocaleState) {
  state = next;
  listeners.forEach((listener) => listener());
}

function readStored(): string | null {
  try {
    return window.localStorage.getItem(LOCALE_STORAGE_KEY);
  } catch {
    return null;
  }
}

function writeStored(locale: Locale) {
  try {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, locale);
  } catch {
    // 隐私模式下只在本次访问生效。
  }
}

function replaceSearch(search: string) {
  const { pathname, search: current, hash } = window.location;
  if (search === current) return;
  window.history.replaceState(window.history.state, '', `${pathname}${search}${hash}`);
}

function overlayFor(locale: Locale): LocaleOverlay {
  if (locale === 'en') return DEFAULT_EN_OVERLAY;
  return EMPTY_OVERLAY;
}

function applyLocale(locale: Locale) {
  if (state.locale === locale && (locale !== 'ja' || state.overlay !== EMPTY_OVERLAY)) return;
  setState({ locale, overlay: overlayFor(locale) });
  if (locale !== 'ja') return;
  void overlayLoader.loadAll(locale).then((overlay) => {
    if (state.locale === locale && overlay !== EMPTY_OVERLAY) setState({ locale, overlay });
  });
}

function initLocale(overlays: readonly string[]) {
  if (initialized) return;
  initialized = true;
  overlayLoader.setAvailable(overlays);
  const resolved = resolveLocale({
    query: readLocaleQuery(window.location.search),
    stored: readStored(),
  });
  keepQuery = resolved.source === 'query';
  applyLocale(resolved.locale);
}

export function setLocale(locale: Locale) {
  chosen = true;
  writeStored(locale);
  replaceSearch(syncLocaleQuery(window.location.search, locale));
  applyLocale(locale);
}

function followQuery() {
  const query = parseLocale(readLocaleQuery(window.location.search));
  if (query) {
    keepQuery = true;
    // 手动选过语言后，历史记录里的旧 ?lang= 不再覆盖当前选择。
    if (chosen) replaceSearch(syncLocaleQuery(window.location.search, state.locale));
    else applyLocale(query);
  } else if (keepQuery) {
    replaceSearch(withLocaleQuery(window.location.search, state.locale));
  }
}

function overlayTitle(pathname: string, overlay: LocaleOverlay): string | null {
  if (overlay === EMPTY_OVERLAY) return null;
  const match = /^\/(weekly|article|skills)\/([^/]+)$/.exec(normalizePathname(pathname));
  if (!match) return null;
  const [, kind, id] = match;
  const value =
    kind === 'weekly'
      ? overlay.issues[id]?.title
      : kind === 'article'
        ? overlay.articles[id]?.title
        : overlay.skills[id]?.name;
  return typeof value === 'string' && value.trim() ? value : null;
}

function titleOverride(pathname: string, locale: Locale, overlay: LocaleOverlay): string | null {
  const match = /^\/(weekly|article|skills)\/([^/]+)$/.exec(normalizePathname(pathname));
  if (!match) return null;
  const [, kind, id] = match;
  if (locale === 'zh') {
    const table = kind === 'weekly' ? zhTitles.issues : kind === 'article' ? zhTitles.articles : zhTitles.skills;
    const value = table[id];
    return typeof value === 'string' && value.trim() ? value : null;
  }
  if (locale === 'en') return overlayTitle(pathname, DEFAULT_EN_OVERLAY);
  return overlayTitle(pathname, overlay);
}

/** 构建期标题是英文。Next 在路由切换时会重写 <title>，这里持续跟随。 */
function useDocumentLocale(pathname: string) {
  const { locale, overlay } = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  useEffect(() => {
    document.documentElement.lang = HTML_LANG[locale];
    let source = document.title;
    let applied = source;
    const override = titleOverride(pathname, locale, overlay);
    const sync = () => {
      if (document.title !== applied) source = document.title;
      applied = localizeDocumentTitle(source, locale, override);
      if (document.title !== applied) document.title = applied;
    };
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(document.head, { childList: true, subtree: true, characterData: true });
    return () => {
      observer.disconnect();
      if (document.title === applied && source !== applied) document.title = source;
    };
  }, [locale, overlay, pathname]);

  useEffect(
    () => () => {
      document.documentElement.lang = HTML_LANG[DEFAULT_LOCALE];
    },
    [],
  );
}

const I18nScope = createContext(false);

const NO_OVERLAYS: readonly string[] = [];

export function I18nProvider({
  children,
  overlays = NO_OVERLAYS,
  zhTitles: titles = EMPTY_ZH_TITLES,
}: {
  children: ReactNode;
  overlays?: readonly string[];
  zhTitles?: ZhDocumentTitles;
}) {
  const pathname = usePathname();
  zhTitles = titles;

  useEffect(() => {
    initLocale(overlays);
    followQuery();
  }, [overlays, pathname]);

  useEffect(() => {
    window.addEventListener('popstate', followQuery);
    return () => window.removeEventListener('popstate', followQuery);
  }, []);

  useDocumentLocale(pathname);

  return <I18nScope.Provider value>{children}</I18nScope.Provider>;
}

const noopSubscribe = () => () => undefined;

/** 作用域之外（后台）固定为中文。 */
function useLocaleState(): LocaleState {
  const scoped = useContext(I18nScope);
  return useSyncExternalStore(
    scoped ? subscribe : noopSubscribe,
    scoped ? getSnapshot : getAdminSnapshot,
    scoped ? getServerSnapshot : getAdminSnapshot,
  );
}

export function useI18n(): I18n {
  return getI18n(useLocaleState().locale);
}

export function useLocaleOverlay(): LocaleOverlay {
  return useLocaleState().overlay;
}

export function useLocalizedArticle<T extends Article>(article: T): T {
  const overlay = useLocaleOverlay();
  return useMemo(() => localizeArticle(article, overlay), [article, overlay]);
}

export function useLocalizedArticles<T extends Article>(articles: T[]): T[] {
  const overlay = useLocaleOverlay();
  return useMemo(() => localizeArticles(articles, overlay), [articles, overlay]);
}

export function useLocalizedIssue<T extends WeeklyIssue | null>(issue: T): T {
  const overlay = useLocaleOverlay();
  return useMemo(() => (issue ? (localizeIssue(issue, overlay) as T) : issue), [issue, overlay]);
}

export function useLocalizedIssues<T extends WeeklyIssue>(issues: T[]): T[] {
  const overlay = useLocaleOverlay();
  return useMemo(() => localizeIssues(issues, overlay), [issues, overlay]);
}

export function useLocalizedSkill<T extends Skill | null>(skill: T): T {
  const overlay = useLocaleOverlay();
  return useMemo(() => (skill ? (localizeSkill(skill, overlay) as T) : skill), [skill, overlay]);
}

export function useLocalizedSkills<T extends Skill>(skills: T[]): T[] {
  const overlay = useLocaleOverlay();
  return useMemo(() => localizeSkills(skills, overlay), [skills, overlay]);
}
