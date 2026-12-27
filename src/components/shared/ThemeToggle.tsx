'use client';
import { useEffect, useSyncExternalStore } from 'react';
import { Moon, Sun } from 'lucide-react';

const STORAGE_KEY = 'sa-theme';

function subscribe(callback: () => void) {
  window.addEventListener('storage', callback);
  window.addEventListener('sa-theme-change', callback);
  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener('sa-theme-change', callback);
  };
}

function getSnapshot(): 'dark' | 'light' {
  const saved = localStorage.getItem(STORAGE_KEY);
  return saved === 'light' ? 'light' : 'dark';
}

function getServerSnapshot(): 'dark' | 'light' | null {
  return null;
}

export default function ThemeToggle({ size = 'default' }: { size?: 'default' | 'sm' }) {
  const theme = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  useEffect(() => {
    if (theme) {
      document.documentElement.setAttribute('data-theme', theme);
    }
  }, [theme]);

  function toggle() {
    const next = theme === 'light' ? 'dark' : 'light';
    localStorage.setItem(STORAGE_KEY, next);
    document.documentElement.setAttribute('data-theme', next);
    window.dispatchEvent(new Event('sa-theme-change'));
  }

  const btnSize = size === 'sm' ? 30 : 36;
  const iconSize = size === 'sm' ? 14 : 16;

  if (theme === null) {
    return <div style={{ width: btnSize, height: btnSize, flexShrink: 0 }} />;
  }

  const isLight = theme === 'light';

  return (
    <button
      id="theme-toggle-btn"
      type="button"
      aria-label={isLight ? 'Switch to dark mode' : 'Switch to light mode'}
      title={isLight ? 'Switch to dark mode' : 'Switch to light mode'}
      onClick={toggle}
      style={{
        width: btnSize,
        height: btnSize,
        borderRadius: '8px',
        border: '1px solid var(--glass-border)',
        background: 'var(--glass)',
        color: 'var(--text-secondary)',
        cursor: 'pointer',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        transition: 'var(--transition)',
        flexShrink: 0,
      }}
    >
      {isLight ? <Moon size={iconSize} /> : <Sun size={iconSize} />}
    </button>
  );
}
