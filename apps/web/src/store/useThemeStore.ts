import { create } from 'zustand';

type Theme = 'light' | 'dark';

const saved = localStorage.getItem('theme');
const initial: Theme =
  saved === 'light' || saved === 'dark'
    ? saved
    : window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';

const apply = (theme: Theme) => document.documentElement.classList.toggle('dark', theme === 'dark');
apply(initial);

export const useThemeStore = create<{ theme: Theme; setTheme: (theme: Theme) => void }>((set) => ({
  theme: initial,
  setTheme: (theme) => {
    localStorage.setItem('theme', theme);
    apply(theme);
    set({ theme });
  },
}));
