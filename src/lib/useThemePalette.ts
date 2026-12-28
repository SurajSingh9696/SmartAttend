'use client';
import { useSyncExternalStore } from 'react';

export interface ThemeChartPalette {
  grid: string;
  tick: string;
  bar: string;
  cursor: string;
  tooltipBg: string;
  tooltipBorder: string;
  textPrimary: string;
}

const DARK_PALETTE: ThemeChartPalette = {
  grid: 'rgba(148, 163, 184, 0.12)',
  tick: '#94a3b8',
  bar: '#3b82f6',
  cursor: 'rgba(148, 163, 184, 0.08)',
  tooltipBg: '#151d2e',
  tooltipBorder: 'rgba(148, 163, 184, 0.22)',
  textPrimary: '#f1f5f9',
};

const LIGHT_PALETTE: ThemeChartPalette = {
  grid: 'rgba(15, 23, 42, 0.08)',
  tick: '#475569',
  bar: '#1d4ed8',
  cursor: 'rgba(15, 23, 42, 0.04)',
  tooltipBg: '#ffffff',
  tooltipBorder: 'rgba(15, 23, 42, 0.14)',
  textPrimary: '#0f172a',
};

function subscribe(callback: () => void) {
  window.addEventListener('sa-theme-change', callback);
  window.addEventListener('storage', callback);
  const observer = new MutationObserver(callback);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme'],
  });
  return () => {
    window.removeEventListener('sa-theme-change', callback);
    window.removeEventListener('storage', callback);
    observer.disconnect();
  };
}

function getThemeSnapshot(): 'dark' | 'light' {
  return document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
}

function getServerSnapshot(): 'dark' | 'light' {
  return 'dark';
}

export function useThemePalette(): ThemeChartPalette {
  const mode = useSyncExternalStore(subscribe, getThemeSnapshot, getServerSnapshot);
  return mode === 'light' ? LIGHT_PALETTE : DARK_PALETTE;
}
