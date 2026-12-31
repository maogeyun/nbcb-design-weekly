'use client';

import Link from 'next/link';
import { createPortal } from 'react-dom';
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type MouseEvent,
  type PointerEvent,
} from 'react';
import { useI18n } from '@/components/providers/I18nProvider';
import { BrandIcon, OctopusMark } from '@/components/v3/PrintMarks';
import {
  NYE_CARD_HOLD_MS,
  NYE_CARD_START_MS,
  NYE_COPY_KEY,
  NYE_LONG_PRESS_MS,
  NYE_PARTICLE_END_MS,
  NYE_PARTICLE_MAX,
  NYE_PARTICLE_MIN,
  NYE_PARTICLE_START_MS,
  NYE_STAGE1_MS,
  NYE_TOTAL_MS,
  decideLogoTrigger,
  pruneClickTimes,
} from '@/lib/nye-2027';

const INK = '#14171F';
const PAPER = '#FAF9F6';
const BLUE = '#3276F9';
const BLUE_DEEP = '#1A47B8';
const COLORS = [BLUE, BLUE_DEEP, INK, PAPER] as const;

type ParticleKind = 'plus' | 'star' | 'ring' | 'scrap' | 'type';

interface Particle {
  kind: ParticleKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vr: number;
  size: number;
  color: string;
  born: number;
  life: number;
}

function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function pick<T>(list: readonly T[]): T {
  return list[Math.floor(Math.random() * list.length)]!;
}

function spawnParticles(originX: number, originY: number, now: number): Particle[] {
  const count = NYE_PARTICLE_MIN + Math.floor(Math.random() * (NYE_PARTICLE_MAX - NYE_PARTICLE_MIN + 1));
  const kinds: ParticleKind[] = ['plus', 'star', 'ring', 'scrap', 'type'];
  return Array.from({ length: count }, (_, index) => {
    const angle = -Math.PI * 0.95 + (Math.PI * 1.35 * index) / Math.max(count - 1, 1) + (Math.random() - 0.5) * 0.22;
    const speed = 3.2 + Math.random() * 4.4;
    return {
      kind: kinds[index % kinds.length]!,
      x: originX,
      y: originY,
      vx: Math.cos(angle) * speed * (0.85 + Math.random() * 0.9),
      vy: Math.sin(angle) * speed - 2.2 - Math.random() * 2.1,
      rot: (Math.random() - 0.5) * 0.8,
      vr: (Math.random() - 0.5) * 0.18,
      size: 8 + Math.random() * 8,
      color: pick(COLORS),
      born: now,
      life: 1400 + Math.random() * 400,
    };
  });
}

function drawStar(ctx: CanvasRenderingContext2D, size: number) {
  ctx.beginPath();
  for (let i = 0; i < 8; i += 1) {
    const radius = i % 2 === 0 ? size : size * 0.38;
    const angle = -Math.PI / 2 + (i * Math.PI) / 4;
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function paintParticle(ctx: CanvasRenderingContext2D, particle: Particle, alpha: number) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(particle.x, particle.y);
  ctx.rotate(particle.rot);
  ctx.lineWidth = 1;
  ctx.strokeStyle = INK;
  ctx.fillStyle = particle.color;
  ctx.lineJoin = 'miter';
  const size = particle.size;

  switch (particle.kind) {
    case 'plus': {
      ctx.beginPath();
      ctx.moveTo(-size, 0);
      ctx.lineTo(size, 0);
      ctx.moveTo(0, -size);
      ctx.lineTo(0, size);
      ctx.strokeStyle = particle.color === PAPER ? INK : particle.color;
      ctx.stroke();
      break;
    }
    case 'star': {
      drawStar(ctx, size);
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'ring': {
      ctx.beginPath();
      ctx.arc(0, 0, size * 0.7, 0, Math.PI * 2);
      ctx.strokeStyle = particle.color === PAPER ? INK : particle.color;
      ctx.stroke();
      break;
    }
    case 'scrap': {
      ctx.beginPath();
      ctx.moveTo(-size, -size * 0.35);
      ctx.lineTo(size * 0.85, -size * 0.55);
      ctx.lineTo(size, size * 0.4);
      ctx.lineTo(-size * 0.7, size * 0.5);
      ctx.closePath();
      ctx.fillStyle = particle.color === INK ? PAPER : particle.color;
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'type': {
      ctx.font = '700 13px "IBM Plex Mono", "JetBrains Mono", ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 1;
      ctx.strokeStyle = INK;
      ctx.fillStyle = particle.color === PAPER || particle.color === INK ? BLUE : particle.color;
      ctx.strokeText('27', 0, 0);
      ctx.fillText('27', 0, 0);
      break;
    }
    default: {
      const exhaustive: never = particle.kind;
      throw new Error(`unknown particle ${exhaustive}`);
    }
  }
  ctx.restore();
}

function FourPointMark() {
  return (
    <svg className="nye-2027-hover__star" viewBox="0 0 12 12" width="10" height="10" aria-hidden="true">
      <path d="M6 0.6 7.15 4.85 11.4 6 7.15 7.15 6 11.4 4.85 7.15 0.6 6 4.85 4.85Z" fill="currentColor" />
    </svg>
  );
}

export function Nye2027Brand({
  siteName,
  locale,
  isHome,
}: {
  siteName: string;
  locale: string;
  isHome: boolean;
}) {
  const { t } = useI18n();
  const brandRef = useRef<HTMLAnchorElement>(null);
  const iconWrapRef = useRef<HTMLSpanElement>(null);
  const clickTimesRef = useRef<number[]>([]);
  const longPressTimerRef = useRef<number | null>(null);
  const longPressFiredRef = useRef(false);
  const pointerStartRef = useRef<{ x: number; y: number } | null>(null);
  const timersRef = useRef<number[]>([]);
  const rafRef = useRef<number | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<Particle[]>([]);
  const runIdRef = useRef(0);
  const [bursting, setBursting] = useState(false);
  const [cardVisible, setCardVisible] = useState(false);
  const [cardLeaving, setCardLeaving] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [cardBox, setCardBox] = useState({ top: 88, left: 72, width: 320 });
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
    if (longPressTimerRef.current != null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  }, []);

  const stopParticles = useCallback(() => {
    if (rafRef.current != null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    particlesRef.current = [];
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
      canvas.remove();
    }
    canvasRef.current = null;
  }, []);

  const cleanupShow = useCallback(() => {
    clearTimers();
    stopParticles();
    setBursting(false);
    setCardVisible(false);
    setCardLeaving(false);
  }, [clearTimers, stopParticles]);

  useEffect(() => () => cleanupShow(), [cleanupShow]);

  const schedule = useCallback((fn: () => void, delay: number) => {
    const id = window.setTimeout(fn, delay);
    timersRef.current.push(id);
    return id;
  }, []);

  const placeCard = useCallback(() => {
    const brand = brandRef.current;
    if (!brand) return;
    const rect = brand.getBoundingClientRect();
    const mobile = window.innerWidth <= 767;
    if (mobile) {
      const width = Math.min(window.innerWidth - 32, 360);
      setCardBox({ top: rect.bottom + 10, left: 16, width });
      return;
    }
    const width = Math.min(428, window.innerWidth - rect.left - 16);
    setCardBox({ top: rect.bottom + 10, left: Math.max(16, rect.left), width });
  }, []);

  useEffect(() => {
    if (!cardVisible) return;
    const onResize = () => placeCard();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [cardVisible, placeCard]);

  const runParticles = useCallback((runId: number) => {
    const brand = brandRef.current;
    const icon = iconWrapRef.current?.querySelector('.v3-brand-icon') ?? brand;
    if (!brand || !icon) return;
    const rect = icon.getBoundingClientRect();
    const canvas = document.createElement('canvas');
    canvas.className = 'nye-2027-canvas';
    canvas.setAttribute('data-nye', 'canvas');
    canvas.setAttribute('aria-hidden', 'true');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = window.innerWidth;
    const height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    const host = document.querySelector('.pc-public-shell') ?? document.body;
    host.appendChild(canvas);
    canvasRef.current = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const started = performance.now();
    particlesRef.current = spawnParticles(rect.left + rect.width / 2, rect.top + rect.height / 2, started);

    const tick = (now: number) => {
      if (runId !== runIdRef.current) return;
      ctx.clearRect(0, 0, width, height);
      const next: Particle[] = [];
      for (const particle of particlesRef.current) {
        const age = now - particle.born;
        if (age >= particle.life) continue;
        particle.vy += 0.085;
        particle.x += particle.vx;
        particle.y += particle.vy;
        particle.rot += particle.vr;
        const fadeStart = particle.life * 0.62;
        const alpha = age < fadeStart ? 1 : Math.max(0, 1 - (age - fadeStart) / (particle.life - fadeStart));
        paintParticle(ctx, particle, alpha);
        next.push(particle);
      }
      particlesRef.current = next;
      if (next.length === 0 || now - started > NYE_PARTICLE_END_MS - NYE_PARTICLE_START_MS + 500) {
        stopParticles();
        return;
      }
      rafRef.current = window.requestAnimationFrame(tick);
    };
    rafRef.current = window.requestAnimationFrame(tick);
  }, [stopParticles]);

  const trigger = useCallback(() => {
    cleanupShow();
    const runId = runIdRef.current + 1;
    runIdRef.current = runId;
    const reduce = prefersReducedMotion();
    setReduced(reduce);
    placeCard();
    setBursting(true);

    if (reduce) {
      setCardVisible(true);
      schedule(() => {
        if (runId !== runIdRef.current) return;
        setCardLeaving(true);
      }, NYE_CARD_HOLD_MS);
      schedule(() => {
        if (runId !== runIdRef.current) return;
        cleanupShow();
      }, NYE_CARD_HOLD_MS + 180);
      return;
    }

    schedule(() => {
      if (runId !== runIdRef.current) return;
      setBursting(false);
    }, NYE_STAGE1_MS);

    schedule(() => {
      if (runId !== runIdRef.current) return;
      runParticles(runId);
    }, NYE_PARTICLE_START_MS);

    schedule(() => {
      if (runId !== runIdRef.current) return;
      placeCard();
      setCardVisible(true);
    }, NYE_CARD_START_MS);

    schedule(() => {
      if (runId !== runIdRef.current) return;
      setCardLeaving(true);
    }, NYE_CARD_START_MS + NYE_CARD_HOLD_MS);

    schedule(() => {
      if (runId !== runIdRef.current) return;
      cleanupShow();
    }, NYE_TOTAL_MS);
  }, [cleanupShow, placeCard, runParticles, schedule]);

  const dismiss = useCallback(() => {
    runIdRef.current += 1;
    cleanupShow();
  }, [cleanupShow]);

  const onClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (longPressFiredRef.current) {
      event.preventDefault();
      longPressFiredRef.current = false;
      return;
    }
    const now = Date.now();
    clickTimesRef.current = pruneClickTimes(clickTimesRef.current, now);
    clickTimesRef.current.push(now);
    const decision = decideLogoTrigger({
      isHome,
      clickTimes: clickTimesRef.current,
      now,
    });
    if (decision.action === 'home') return;
    event.preventDefault();
    if (decision.action === 'easter-egg') {
      clickTimesRef.current = [];
      trigger();
    }
  };

  const clearLongPress = () => {
    if (longPressTimerRef.current != null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    pointerStartRef.current = null;
  };

  const onPointerDown = (event: PointerEvent<HTMLAnchorElement>) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    longPressFiredRef.current = false;
    pointerStartRef.current = { x: event.clientX, y: event.clientY };
    if (longPressTimerRef.current != null) window.clearTimeout(longPressTimerRef.current);
    longPressTimerRef.current = window.setTimeout(() => {
      longPressTimerRef.current = null;
      longPressFiredRef.current = true;
      clickTimesRef.current = [];
      trigger();
    }, NYE_LONG_PRESS_MS);
  };

  const onPointerMove = (event: PointerEvent<HTMLAnchorElement>) => {
    const start = pointerStartRef.current;
    if (!start) return;
    if (Math.hypot(event.clientX - start.x, event.clientY - start.y) > 10) clearLongPress();
  };

  const copy = t(NYE_COPY_KEY);

  const overlay =
    mounted && cardVisible
      ? createPortal(
          <>
            {cardVisible ? (
              <button
                type="button"
                className={`nye-2027-card${cardLeaving ? ' is-leaving' : ''}${reduced ? ' is-static' : ''}`}
                data-nye="card"
                style={{ top: cardBox.top, left: cardBox.left, width: cardBox.width }}
                onClick={dismiss}
                aria-label={`${copy} · ${t('点击关闭')}`}
              >
                <span className="nye-2027-card__bar" aria-hidden="true" />
                <i className="nye-2027-card__cross nye-2027-card__cross--tl" aria-hidden="true" />
                <i className="nye-2027-card__cross nye-2027-card__cross--tr" aria-hidden="true" />
                <i className="nye-2027-card__cross nye-2027-card__cross--bl" aria-hidden="true" />
                <i className="nye-2027-card__cross nye-2027-card__cross--br" aria-hidden="true" />
                <span className="nye-2027-card__year" data-nye="year" aria-hidden="true">
                  <span className="nye-2027-card__stable">202</span>
                  {reduced ? (
                    <span className="nye-2027-card__digit nye-2027-card__digit--now">7</span>
                  ) : (
                    <span className="nye-2027-card__flip">
                      <span className="nye-2027-card__digit nye-2027-card__digit--old">6</span>
                      <span className="nye-2027-card__digit nye-2027-card__digit--now">7</span>
                    </span>
                  )}
                </span>
                <span className="nye-2027-card__copy" data-nye="copy">
                  {copy}
                </span>
                <span className="nye-2027-card__stamp" aria-hidden="true">
                  <OctopusMark className="nye-2027-card__octopus" />
                </span>
              </button>
            ) : null}
          </>,
          document.querySelector('.pc-public-shell') ?? document.body,
        )
      : null;

  return (
    <>
      <Link
        ref={brandRef}
        href="/"
        aria-label={siteName}
        className={`pc-public-header__brand${bursting ? ' is-nye-burst' : ''}`}
        data-nye="brand"
        suppressHydrationWarning
        onClick={onClick}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={clearLongPress}
        onPointerCancel={clearLongPress}
        onPointerLeave={clearLongPress}
      >
        <span className="nye-2027-icon" ref={iconWrapRef}>
          <BrandIcon size={36} />
        </span>
        <span className="v3-brand-name">{siteName}</span>
        {locale === 'en' ? null : (
          <span className="v3-brand-en" aria-hidden="true">
            MOYU
            <br />
            WEEKLY
          </span>
        )}
        <span className="nye-2027-hover" data-nye="hover-mark" aria-hidden="true">
          <FourPointMark />
          2027
        </span>
      </Link>
      {overlay}
    </>
  );
}
