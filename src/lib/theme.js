import { writable } from 'svelte/store';

const KEY = 'saishogen-theme';

function resolveInitial() {
  if (typeof window === 'undefined') return 'light';
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    /* storage unavailable */
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function apply(theme) {
  if (typeof document === 'undefined') return;
  document.documentElement.classList.toggle('dark', theme === 'dark');
}

export const theme = writable(resolveInitial());

theme.subscribe((t) => {
  try {
    localStorage.setItem(KEY, t);
  } catch {
    /* storage unavailable */
  }
  apply(t);
});

export function toggleTheme() {
  theme.update((t) => (t === 'dark' ? 'light' : 'dark'));
}
