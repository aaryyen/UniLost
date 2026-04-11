import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';

const STORAGE_KEY = 'unilost_theme_preferences';

export const ACCENT_OPTIONS = [
  { id: 'blue', label: 'Blue', hex: '#3b82f6' },
  { id: 'violet', label: 'Violet', hex: '#8b5cf6' },
  { id: 'rose', label: 'Rose', hex: '#ef4444' },
  { id: 'emerald', label: 'Emerald', hex: '#10b981' },
  { id: 'amber', label: 'Amber', hex: '#f59e0b' },
];

const DEFAULT_THEME = {
  mode: 'light',
  accentColor: ACCENT_OPTIONS[0].hex,
};

const ThemeContext = createContext(null);

function getStoredTheme() {
  if (typeof window === 'undefined') {
    return DEFAULT_THEME;
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : null;

    const mode = parsed?.mode === 'dark' ? 'dark' : 'light';
    const accentColor = ACCENT_OPTIONS.some((option) => option.hex === parsed?.accentColor)
      ? parsed.accentColor
      : DEFAULT_THEME.accentColor;

    return { mode, accentColor };
  } catch {
    return DEFAULT_THEME;
  }
}

function applyTheme({ mode, accentColor }) {
  const root = document.documentElement;
  root.classList.remove('light', 'dark');
  root.classList.add(mode);
  root.style.setProperty('--primary', accentColor);
}

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(getStoredTheme);

  useEffect(() => {
    applyTheme(theme);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(theme));
  }, [theme]);

  const value = useMemo(() => ({
    mode: theme.mode,
    accentColor: theme.accentColor,
    accentOptions: ACCENT_OPTIONS,
    setMode: (mode) => setTheme((current) => ({ ...current, mode })),
    toggleMode: () => setTheme((current) => ({
      ...current,
      mode: current.mode === 'light' ? 'dark' : 'light',
    })),
    setAccentColor: (accentColor) => setTheme((current) => ({ ...current, accentColor })),
  }), [theme]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const context = useContext(ThemeContext);

  if (!context) {
    throw new Error('useTheme must be used inside <ThemeProvider>');
  }

  return context;
}

export default ThemeContext;
