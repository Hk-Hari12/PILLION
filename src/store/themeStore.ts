import { create } from 'zustand';

type ThemeMode = 'light' | 'dark';

interface ThemeState {
  theme: ThemeMode;
  setTheme: (mode: ThemeMode) => void;
  toggleTheme: () => void;
  initTheme: () => void;
}

function applyThemeToDom(mode: ThemeMode) {
  if (typeof document !== 'undefined') {
    document.documentElement.classList.toggle('dark', mode === 'dark');
  }
}

export const useThemeStore = create<ThemeState>((set, get) => ({
  theme: 'light',
  setTheme: (mode) => {
    applyThemeToDom(mode);
    try {
      window.localStorage.setItem('pillion_theme', mode);
    } catch {
      // Ignore storage access errors in restricted iframes
    }
    set({ theme: mode });
  },
  toggleTheme: () => {
    const next: ThemeMode = get().theme === 'light' ? 'dark' : 'light';
    get().setTheme(next);
  },
  initTheme: () => {
    let initial: ThemeMode = 'light';
    try {
      const saved = window.localStorage.getItem('pillion_theme');
      if (saved === 'dark' || saved === 'light') {
        initial = saved;
      }
    } catch {
      initial = 'light';
    }
    applyThemeToDom(initial);
    set({ theme: initial });
  },
}));
