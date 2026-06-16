/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        primary: 'var(--color-accent)',
        'primary-hover': 'var(--color-accent-hover)',
        surface: 'var(--color-bg-secondary)',
        card: 'var(--color-bg-card)',
        border: 'var(--color-border)',
        'border-light': 'var(--color-border-light)',
        muted: 'var(--color-text-secondary)',
        'muted-dark': 'var(--color-text-muted)',
        danger: 'var(--color-danger)',
        'danger-bg': 'var(--color-danger-bg)',
        success: 'var(--color-success)',
        'success-bg': 'var(--color-success-bg)',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
      },
      borderRadius: {
        xl: '12px',
        '2xl': '16px',
      },
      keyframes: {
        'slide-in': {
          '0%': { transform: 'translateX(100%)', opacity: '0' },
          '100%': { transform: 'translateX(0)', opacity: '1' },
        },
        'fade-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        'scale-in': {
          '0%': { transform: 'scale(0.95)', opacity: '0' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
      },
      animation: {
        'slide-in': 'slide-in 0.2s ease-out',
        'fade-in': 'fade-in 0.15s ease-out',
        'scale-in': 'scale-in 0.15s ease-out',
      },
    },
  },
  plugins: [],
};
