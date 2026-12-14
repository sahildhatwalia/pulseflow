import { Sun, Moon } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext.jsx';

export function ThemeToggle({ variant = 'icon', showLabel = false, className = '' }) {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';

  if (variant === 'pill') {
    return (
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
        title={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
        className={`inline-flex items-center gap-1 rounded-pill border border-line bg-bg p-1 cursor-pointer transition-colors hover:border-primary/50 ${className}`}
      >
        <span
          className={`w-7 h-7 rounded-pill flex items-center justify-center transition-colors ${
            !isDark ? 'bg-surface border border-line text-[#d97706]' : 'text-muted'
          }`}
        >
          <Sun className="w-4 h-4" aria-hidden="true" />
        </span>
        <span
          className={`w-7 h-7 rounded-pill flex items-center justify-center transition-colors ${
            isDark ? 'bg-surface border border-line text-accent' : 'text-muted'
          }`}
        >
          <Moon className="w-4 h-4" aria-hidden="true" />
        </span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      title={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      className={`inline-flex items-center justify-center gap-2 h-10 px-3 rounded-control border border-line bg-surface text-ink hover:bg-soft transition-colors cursor-pointer ${className}`}
    >
      {isDark ? (
        <Sun className="w-4 h-4 text-accent shrink-0" aria-hidden="true" />
      ) : (
        <Moon className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
      )}
      {showLabel && <span className="text-[14px] font-bold">{isDark ? 'Light' : 'Dark'}</span>}
    </button>
  );
}
