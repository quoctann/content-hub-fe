import { expect, it } from 'vitest';
import { readInitialTheme, useThemeStore } from './theme.store';

it('prefers the shared key and drops the old admin key', () => {
  localStorage.setItem('content-hub-theme', 'light');
  localStorage.setItem('admin-theme', 'dark');
  expect(readInitialTheme()).toBe('light');
  expect(localStorage.getItem('admin-theme')).toBeNull();
});

it('adopts the old admin key when there is no shared one', () => {
  localStorage.setItem('admin-theme', 'dark');
  expect(readInitialTheme()).toBe('dark');
});

it('keeps the document and storage in step when toggled', () => {
  useThemeStore.getState().toggleTheme();
  const { theme } = useThemeStore.getState();
  expect(document.documentElement.classList.contains('dark')).toBe(theme === 'dark');
  expect(localStorage.getItem('content-hub-theme')).toBe(theme);
});
