'use client';
import { useEffect, useRef, useSyncExternalStore } from 'react';
import { flushSync } from 'react-dom';
import { Moon, Sun } from 'lucide-react';

const STORAGE_KEY = 'sa-theme';

type ThemeMode = 'dark' | 'light';

function subscribe(callback: () => void) {
  window.addEventListener('storage', callback);
  window.addEventListener('sa-theme-change', callback);
  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener('sa-theme-change', callback);
  };
}

function getSnapshot(): ThemeMode {
  const attr = document.documentElement.getAttribute('data-theme');
  if (attr === 'light' || attr === 'dark') return attr;
  const saved = localStorage.getItem(STORAGE_KEY);
  return saved === 'light' ? 'light' : 'dark';
}

function getServerSnapshot(): ThemeMode | null {
  return null;
}

export default function ThemeToggle({ size = 'default' }: { size?: 'default' | 'sm' }) {
  const theme = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const fallbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (theme) {
      document.documentElement.setAttribute('data-theme', theme);
    }
    return () => {
      if (fallbackTimerRef.current) clearTimeout(fallbackTimerRef.current);
    };
  }, [theme]);

  const applyTheme = (next: ThemeMode) => {
    localStorage.setItem(STORAGE_KEY, next);
    document.documentElement.setAttribute('data-theme', next);
    window.dispatchEvent(new CustomEvent('sa-theme-change', { detail: { theme: next } }));
  };

  function toggle(e: React.MouseEvent<HTMLButtonElement>) {
    const next: ThemeMode = theme === 'light' ? 'dark' : 'light';
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const rect = e.currentTarget.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    if (typeof document.startViewTransition === 'function' && !prefersReducedMotion) {
      const transition = document.startViewTransition(() => {
        flushSync(() => {
          applyTheme(next);
        });
      });

      transition.ready
        .then(() => {
          document.documentElement.animate(
            {
              clipPath: [
                `circle(12px at ${x}px ${y}px)`,
                `circle(${endRadius}px at ${x}px ${y}px)`,
              ],
            },
            {
              duration: 640,
              easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
              pseudoElement: '::view-transition-new(root)',
            }
          );
        })
        .catch(() => {});
      return;
    }

    if (!prefersReducedMotion) {
      if (fallbackTimerRef.current) clearTimeout(fallbackTimerRef.current);
      document.documentElement.classList.add('theme-animating');
      applyTheme(next);
      fallbackTimerRef.current = setTimeout(() => {
        document.documentElement.classList.remove('theme-animating');
      }, 540);
      return;
    }

    applyTheme(next);
  }

  const iconSize = size === 'sm' ? 15 : 17;
  const sizeClass = size === 'sm' ? 'theme-toggle-sm' : '';

  if (theme === null) {
    return (
      <div
        className={`theme-toggle-btn ${sizeClass}`}
        style={{ visibility: 'hidden' }}
        aria-hidden="true"
      />
    );
  }

  const isLight = theme === 'light';

  return (
    <button
      id="theme-toggle-btn"
      type="button"
      className={`theme-toggle-btn ${sizeClass}`}
      aria-label={isLight ? 'Switch to dark mode' : 'Switch to light mode'}
      title={isLight ? 'Switch to dark mode' : 'Switch to light mode'}
      onClick={toggle}
    >
      <span className={`theme-toggle-icon sun ${isLight ? 'is-active' : 'is-inactive'}`} aria-hidden="true">
        <Sun size={iconSize} />
      </span>
      <span className={`theme-toggle-icon moon ${!isLight ? 'is-active' : 'is-inactive'}`} aria-hidden="true">
        <Moon size={iconSize} />
      </span>
    </button>
  );
}
