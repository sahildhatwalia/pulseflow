/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Atkinson Hyperlegible"', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        primary: 'var(--color-primary)',
        soft: 'var(--color-soft)',
        accent: 'var(--color-accent)',
        bg: 'var(--color-bg)',
        surface: 'var(--color-surface)',
        ink: 'var(--color-text)',
        muted: 'var(--color-muted)',
        line: 'var(--color-line)',
        low: 'var(--color-low)',
        mid: 'var(--color-mid)',
        high: 'var(--color-high)',
        brand: {
          50: '#e7f4f1',
          100: '#cfe9e3',
          500: '#0f6b6b',
          600: '#0f6b6b',
          700: '#0b5353',
          900: '#14312f',
        },
        esi: {
          1: 'var(--color-high)',
          2: 'var(--color-accent)',
          3: 'var(--color-mid)',
          4: 'var(--color-low)',
          5: 'var(--color-primary)',
        },
      },
      borderRadius: {
        card: '16px',
        control: '10px',
        pill: '999px',
      },
    },
  },
  plugins: [],
};
