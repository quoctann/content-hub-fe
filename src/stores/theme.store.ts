/**
 * Theme Store (Zustand)
 *
 * Single source of truth for light/dark, shared by the public site, the admin
 * dashboard and toasts. Keeps <html class="dark"> and localStorage in step.
 */

import { create } from 'zustand';

export type Theme = 'light' | 'dark';

const STORAGE_KEY = 'content-hub-theme';
const LEGACY_ADMIN_KEY = 'admin-theme';

interface ThemeState {
  theme: Theme;
  toggleTheme: () => void;
}

function isTheme(value: string | null): value is Theme {
  return value === 'light' || value === 'dark';
}

export function readInitialTheme(): Theme {
  const legacy = localStorage.getItem(LEGACY_ADMIN_KEY);
  localStorage.removeItem(LEGACY_ADMIN_KEY);
  const stored = localStorage.getItem(STORAGE_KEY);
  if (isTheme(stored)) return stored;
  if (isTheme(legacy)) return legacy;
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function applyTheme(theme: Theme) {
  document.documentElement.classList.toggle('dark', theme === 'dark');
  localStorage.setItem(STORAGE_KEY, theme);
}

export const useThemeStore = create<ThemeState>()((set, get) => {
  const theme = readInitialTheme();
  applyTheme(theme);
  return {
    theme,
    toggleTheme: () => {
      const next = get().theme === 'light' ? 'dark' : 'light';
      applyTheme(next);
      set({ theme: next });
    },
  };
});
