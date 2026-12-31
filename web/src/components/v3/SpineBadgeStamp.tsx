'use client';

import type { MessageKey } from '@/lib/i18n/messages';
import { useI18n } from '@/components/providers/I18nProvider';
import { useCallback, useEffect, useId, useRef, useState, useSyncExternalStore } from 'react';
import {
  BUBBLE_DURATION_MS,
  COMBO_WINDOW_MS,
  IDLE_COMBO,
  SPINE_BADGE_VARIANTS,
  advanceCombo,
  immediateComboAction,
  resolveRouteAction,
  resolveSpineBadge,
  resolveTimeBadge,
  settledComboAction,
  spineBadgeCode,
  toggleFridayOverride,
  type ComboState,
  type SpineBadgeSource,
  type SpineBadgeVariant,
} from '@/lib/spine-badge';
import { prefersReducedMotion } from '@/lib/url-state';
import { pad2, type ShellIssue } from '@/lib/v3-editorial';
import { SpineBadge } from './SpineBadge';
import { ArrowRight } from './V3Arrows';

/* ---------- 栏目筛选同步 ---------- */

let activeCategory: string | null = null;
const categoryListeners = new Set<() => void>();

function setActiveCategory(next: string | null) {
  if (activeCategory === next) return;
  activeCategory = next;
  categoryListeners.forEach((listener) => listener());
}

function subscribeCategory(listener: () => void) {
  categoryListeners.add(listener);
  return () => {
    categoryListeners.delete(listener);
  };
}

const getCategory = () => activeCategory;
const getServerCategory = () => null;

/** 页面把当前栏目筛选同步给蓝脊，离开页面时清除。 */
export function useSpineBadgeCategory(category: string | null | undefined) {
  useEffect(() => {
    setActiveCategory(category ?? null);
    return () => setActiveCategory(null);
  }, [category]);
}

/* ---------- 交互 ---------- */

const MOTION_MS = 380;
const DESKTOP_QUERY = '(min-width: 1024px)';

const SOURCE_LABELS: Record<SpineBadgeSource, MessageKey> = {
  session: '本次试戴',
  time: '时间彩蛋',
  issue: '本期专属',
  category: '栏目筛选',
  route: '自动规则',
  default: '自动规则',
};

type Bubble =
  | { kind: 'copy'; seq: number }
  | { kind: 'stamp'; seq: number }
  | { kind: 'friday'; seq: number; unlocked: boolean };

function useMotion(): [boolean, () => void] {
  const [playing, setPlaying] = useState(false);
  const timer = useRef<number | null>(null);

  const play = useCallback(() => {
    if (timer.current !== null || prefersReducedMotion()) return;
    setPlaying(true);
    timer.current = window.setTimeout(() => {
      timer.current = null;
      setPlaying(false);
    }, MOTION_MS);
  }, []);

  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
      timer.current = null;
    },
    [],
  );

  return [playing, play];
}

function scrollToArchiveFilter() {
  const target = document.querySelector<HTMLElement>('[data-spine-anchor="archive-filter"]');
  if (!target) return;
  const top = target.getBoundingClientRect().top + window.scrollY - 24;
  window.scrollTo({
    top: Math.max(0, top),
    behavior: prefersReducedMotion() ? 'auto' : 'smooth',
  });
}

function DrawerItem({
  variant,
  active,
  onPick,
}: {
  variant: SpineBadgeVariant;
  active: boolean;
  onPick: (variant: SpineBadgeVariant) => void;
}) {
  const { badge } = useI18n();
  const [playing, play] = useMotion();
  const { label } = badge(variant);
  return (
    <li>
      <button
        type="button"
        className={`v3-spine-drawer__item${active ? ' is-active' : ''}`}
        aria-pressed={active}
        title={label}
        onClick={() => onPick(variant)}
        onPointerEnter={play}
        onFocus={play}
      >
        <span className="v3-spine-drawer__swatch">
          <SpineBadge variant={variant} playing={playing} />
        </span>
        <span className="v3-spine-drawer__code">{spineBadgeCode(variant)}</span>
        <span className="v3-spine-drawer__label">{label}</span>
      </button>
    </li>
  );
}

export function SpineBadgeStamp({
  path,
  issue,
  issueBadge,
  issueCount,
  onOpenSearch,
}: {
  path: string;
  issue: ShellIssue | null;
  issueBadge?: SpineBadgeVariant;
  issueCount: number;
  onOpenSearch: () => void;
}) {
  const i18n = useI18n();
  const { t } = i18n;
  const category = useSyncExternalStore(subscribeCategory, getCategory, getServerCategory);
  const [timeBadge, setTimeBadge] = useState<SpineBadgeVariant | null>(null);
  // 只存在内存里：站内切换页面保留，刷新即恢复自动规则。
  const [override, setOverride] = useState<SpineBadgeVariant | null>(null);
  const [bubble, setBubble] = useState<Bubble | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [playing, play] = useMotion();
  const [shaking, shake] = useMotion();

  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLDivElement>(null);
  const combo = useRef<ComboState>(IDLE_COMBO);
  const settleTimer = useRef<number | null>(null);
  const openedAt = useRef(0);
  const seq = useRef(0);
  const drawerId = useId();

  const { variant, source } = resolveSpineBadge({
    sessionOverride: override,
    timeBadge,
    issueBadge,
    category,
    pathname: path,
  });
  const meta = i18n.badge(variant);

  // 时间规则只在挂载后判定，保证静态 HTML 与首次渲染一致。
  useEffect(() => {
    const sync = () => setTimeBadge(resolveTimeBadge(new Date()));
    sync();
    const interval = window.setInterval(sync, 60_000);
    document.addEventListener('visibilitychange', sync);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', sync);
    };
  }, []);

  const clearSettle = useCallback(() => {
    if (settleTimer.current !== null) window.clearTimeout(settleTimer.current);
    settleTimer.current = null;
  }, []);

  useEffect(
    () => () => {
      clearSettle();
      combo.current = IDLE_COMBO;
    },
    [path, clearSettle],
  );

  useEffect(() => {
    if (!bubble) return;
    const timer = window.setTimeout(() => setBubble(null), BUBBLE_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, [bubble]);

  const closeDrawer = useCallback((restoreFocus: boolean) => {
    setDrawerOpen(false);
    if (restoreFocus) buttonRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!drawerOpen) return;
    drawerRef.current?.focus({ preventScroll: true });
    const desktop = window.matchMedia(DESKTOP_QUERY);
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !document.querySelector('.v2-cmdk')) closeDrawer(true);
    };
    const onPointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !rootRef.current?.contains(event.target)) {
        closeDrawer(false);
      }
    };
    const onResize = () => {
      if (!desktop.matches) closeDrawer(false);
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown);
    desktop.addEventListener('change', onResize);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown);
      desktop.removeEventListener('change', onResize);
    };
  }, [drawerOpen, closeDrawer]);

  const nextSeq = () => {
    seq.current += 1;
    return seq.current;
  };

  const settle = (count: number) => {
    combo.current = IDLE_COMBO;
    settleTimer.current = null;
    const action = settledComboAction(count);
    if (action === 'toggle-friday') {
      const next = toggleFridayOverride(override);
      setOverride(next);
      setBubble({ kind: 'friday', seq: nextSeq(), unlocked: next !== null });
      return;
    }
    if (action !== 'route') return;
    const routeAction = resolveRouteAction(path);
    if (routeAction === 'archive-filter') scrollToArchiveFilter();
    if (routeAction === 'search') {
      setBubble(null);
      buttonRef.current?.focus({ preventScroll: true });
      onOpenSearch();
    }
  };

  const onClick = () => {
    if (!window.matchMedia(DESKTOP_QUERY).matches) return;
    if (drawerOpen) {
      // 吞掉 7 连击之后多点的几下，避免抽屉刚打开就被关掉。
      const now = Date.now();
      if (now - openedAt.current <= COMBO_WINDOW_MS) {
        openedAt.current = now;
        return;
      }
      closeDrawer(false);
      return;
    }
    clearSettle();
    const state = advanceCombo(combo.current, Date.now());
    combo.current = state;
    play();

    const action = immediateComboAction(state.count);
    if (action === 'drawer') {
      combo.current = IDLE_COMBO;
      openedAt.current = state.lastAt;
      setBubble(null);
      setDrawerOpen(true);
      return;
    }
    if (action === 'bubble') setBubble({ kind: 'copy', seq: nextSeq() });
    if (action === 'stamp') {
      shake();
      setBubble({ kind: 'stamp', seq: nextSeq() });
    }
    settleTimer.current = window.setTimeout(() => settle(state.count), COMBO_WINDOW_MS);
  };

  const pick = (next: SpineBadgeVariant) => {
    setOverride(next);
    play();
  };

  const issueCode = issue ? (issue.special ? 'SP' : pad2(issue.number)) : '--';

  return (
    <div className="v3-spine-stamp" ref={rootRef}>
      <button
        ref={buttonRef}
        type="button"
        className={`v3-spine__stamp${shaking ? ' is-shaking' : ''}`}
        aria-label={t('摸鱼徽章：{label}', { label: meta.label })}
        aria-expanded={drawerOpen ? true : undefined}
        aria-controls={drawerOpen ? drawerId : undefined}
        data-source={source}
        onClick={onClick}
        onPointerEnter={play}
        onFocus={play}
      >
        <SpineBadge variant={variant} playing={playing} />
      </button>

      <div className="v3-spine-bubble-slot" role="status" aria-live="polite">
        {bubble ? (
          <button
            key={bubble.seq}
            type="button"
            className={`v3-spine-bubble v3-spine-bubble--${bubble.kind}`}
            data-kind={bubble.kind}
            title={t('点击关闭')}
            onClick={() => setBubble(null)}
          >
            {bubble.kind === 'stamp' ? (
              <>
                <span className="v3-spine-bubble__seal" aria-hidden="true">
                  {issueCode}
                </span>
                <span className="v3-spine-bubble__body">
                  <span className="v3-spine-bubble__head">{t('当期印记 · STAMP')}</span>
                  <span>
                    {issue
                      ? t('{label} · 已出刊 {n} 期', {
                          label: issue.special ? t('跨年特刊') : i18n.issueYear(issue.year, issue.number),
                          n: issueCount,
                        })
                      : t('摸鱼周刊筹备中')}
                  </span>
                </span>
              </>
            ) : (
              <span className="v3-spine-bubble__body">
                <span className="v3-spine-bubble__head">
                  NO.{spineBadgeCode(variant)} · {meta.label}
                </span>
                <span>
                  {bubble.kind === 'friday'
                    ? bubble.unlocked
                      ? t('摸鱼模式已解锁。再连点 5 下就能摘下墨镜。')
                      : t('墨镜已摘下，徽章恢复自动规则。')
                    : meta.copy}
                </span>
                {bubble.kind === 'copy' && resolveRouteAction(path) === 'archive-filter' ? (
                  <span className="v3-spine-bubble__hint">
                    {t('带你去筛选区')}
                    <ArrowRight />
                  </span>
                ) : null}
              </span>
            )}
          </button>
        ) : null}
      </div>

      {drawerOpen ? (
        <div
          ref={drawerRef}
          id={drawerId}
          className="v3-spine-drawer"
          role="dialog"
          aria-label={t('16 款徽章图鉴试戴')}
          tabIndex={-1}
        >
          <div className="v3-spine-drawer__top">
            <div>
              <strong className="v3-spine-drawer__title">{t('徽章图鉴试戴')}</strong>
              <span className="v3-spine-drawer__meta">SPINE BADGES · 16</span>
            </div>
            <button
              type="button"
              className="v3-spine-drawer__close"
              aria-label={t('关闭徽章图鉴')}
              onClick={() => closeDrawer(true)}
            >
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
                <path d="M2 2l8 8M10 2l-8 8" />
              </svg>
            </button>
          </div>
          <ul className="v3-spine-drawer__grid">
            {SPINE_BADGE_VARIANTS.map((item) => (
              <DrawerItem key={item} variant={item} active={item === variant} onPick={pick} />
            ))}
          </ul>
          <div className="v3-spine-drawer__foot">
            <p aria-live="polite">
              <span className="v3-spine-drawer__now">
                {t(SOURCE_LABELS[source])} · NO.{spineBadgeCode(variant)} {meta.label}
              </span>
              <span className="v3-spine-drawer__copy">{meta.copy}</span>
            </p>
            <button
              type="button"
              className="v3-spine-drawer__reset"
              aria-disabled={override === null}
              onClick={() => setOverride(null)}
            >
              {t('恢复自动规则')}
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
