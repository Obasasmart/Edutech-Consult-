import { ReactNode, useEffect, useRef, useState } from 'react';

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Lightweight IntersectionObserver fade + subtle slide-up reveal.
 * Compositor-only (transform + opacity) and never traps content invisible.
 */
export function Reveal({
  children,
  className = '',
  delayMs = 0,
}: {
  children: ReactNode;
  className?: string;
  delayMs?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState<boolean>(
    () => typeof window === 'undefined' || !('IntersectionObserver' in window) || prefersReducedMotion()
  );

  useEffect(() => {
    if (visible) return;
    const node = ref.current;
    if (!node) {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.08, rootMargin: '0px 0px -30px 0px' }
    );

    observer.observe(node);

    // Safety fallback so content is always reachable even on unusual mobile viewports
    const timer = window.setTimeout(() => setVisible(true), 900);

    return () => {
      observer.disconnect();
      window.clearTimeout(timer);
    };
  }, [visible]);

  return (
    <div
      ref={ref}
      style={delayMs > 0 && visible ? { transitionDelay: `${Math.min(delayMs, 240)}ms` } : undefined}
      className={`reveal-base ${visible ? 'reveal-visible' : ''} ${className}`}
    >
      {children}
    </div>
  );
}

/**
 * Smooth animated counter strictly for genuine numeric statistics (e.g. Admin Dashboard KPIs).
 */
export function AnimatedCounter({ value, durationMs = 550 }: { value: number; durationMs?: number }) {
  const safeTarget = Number.isFinite(value) ? Math.max(0, Math.round(value)) : 0;
  const [display, setDisplay] = useState<number>(() => (prefersReducedMotion() ? safeTarget : 0));

  useEffect(() => {
    if (prefersReducedMotion() || safeTarget === 0) {
      setDisplay(safeTarget);
      return;
    }

    let rafId = 0;
    const start = performance.now();
    const startVal = 0;

    const tick = (now: number) => {
      const elapsed = now - start;
      const progress = Math.min(1, elapsed / durationMs);
      // Cubic ease-out for calm settling
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(startVal + (safeTarget - startVal) * eased));
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [safeTarget, durationMs]);

  return <span className="tabular-nums">{display.toLocaleString('en-NG')}</span>;
}

/**
 * Lightweight CSS loading indicator using brand colors.
 */
export function BrandSpinner({ label = 'Loading Edutech Consult...' }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-20 text-center" role="status" aria-live="polite">
      <div className="edutech-spinner" aria-hidden="true" />
      <p className="font-serif text-lg text-navy-900">{label}</p>
    </div>
  );
}
