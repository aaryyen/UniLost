import React from 'react';
import { MoonStar, SunMedium } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import './ThemeSwitcher.css';

export default function ThemeSwitcher({ className = '' }) {
  const {
    mode,
    setMode,
    accentColor,
    setAccentColor,
    accentOptions,
  } = useTheme();

  return (
    <div className={`theme-switcher ${className}`.trim()}>
      <div className="theme-switcher__section">
        <span className="theme-switcher__label">Mode</span>
        <div className="theme-switcher__segmented" role="tablist" aria-label="Theme mode">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'light'}
            className={`theme-switcher__segment ${mode === 'light' ? 'theme-switcher__segment--active' : ''}`}
            onClick={() => setMode('light')}
          >
            <SunMedium size={14} />
            Light
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'dark'}
            className={`theme-switcher__segment ${mode === 'dark' ? 'theme-switcher__segment--active' : ''}`}
            onClick={() => setMode('dark')}
          >
            <MoonStar size={14} />
            Dark
          </button>
        </div>
      </div>

      <div className="theme-switcher__section">
        <span className="theme-switcher__label">Accent</span>
        <div className="theme-switcher__colors" role="list" aria-label="Accent color">
          {accentOptions.map((option) => (
            <button
              key={option.id}
              type="button"
              className={`theme-switcher__dot ${accentColor === option.hex ? 'theme-switcher__dot--active' : ''}`}
              style={{ '--theme-dot': option.hex }}
              onClick={() => setAccentColor(option.hex)}
              aria-label={option.label}
              title={option.label}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
