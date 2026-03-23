/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: ['class'],
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['DM Sans', 'sans-serif'],
        mono: ['DM Mono', 'monospace'],
      },
      colors: {
        // Brand palette
        forest: {
          50:  '#f0f9f4',
          100: '#dcf0e7',
          200: '#bbe1d0',
          300: '#8cc9b1',
          400: '#58ab8c',
          500: '#369070',
          600: '#277359',
          700: '#215d49',
          800: '#1e4a3b',
          900: '#1B5E3B',
          950: '#0d3322',
        },
        amber: {
          50:  '#fdf8ee',
          100: '#faefd2',
          200: '#f5dda5',
          300: '#eec56d',
          400: '#e8ab47',
          500: '#D4860B',
          600: '#c07308',
          700: '#9e5c0a',
          800: '#81490f',
          900: '#6a3c10',
        },
        surface: {
          DEFAULT: '#F8F7F4',
          50:  '#FDFCFB',
          100: '#F8F7F4',
          200: '#F0EEE9',
          300: '#E5E2DB',
          400: '#D4D0C8',
          500: '#B8B3A8',
        },
        // Role-specific badge colors
        role: {
          admin:       { bg: '#EFF6FF', text: '#1E40AF', border: '#BFDBFE' },
          distributor: { bg: '#FFF7ED', text: '#9A3412', border: '#FED7AA' },
          producer:    { bg: '#F0FDF4', text: '#15803D', border: '#BBF7D0' },
          consumer:    { bg: '#FAF5FF', text: '#7E22CE', border: '#E9D5FF' },
        },
      },
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)',
      },
      boxShadow: {
        'card': '0 1px 3px 0 rgb(0 0 0 / 0.06), 0 1px 2px -1px rgb(0 0 0 / 0.06)',
        'card-hover': '0 4px 12px 0 rgb(0 0 0 / 0.08), 0 2px 4px -2px rgb(0 0 0 / 0.06)',
        'sidebar': '1px 0 0 0 #E5E2DB',
        'topbar':  '0 1px 0 0 #E5E2DB',
      },
      animation: {
        'fade-in': 'fadeIn 0.2s ease-out',
        'slide-up': 'slideUp 0.25s ease-out',
        'slide-right': 'slideRight 0.2s ease-out',
        'pulse-dot': 'pulseDot 2s infinite',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%':   { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        slideRight: {
          '0%':   { opacity: '0', transform: 'translateX(-8px)' },
          '100%': { opacity: '1', transform: 'translateX(0)' },
        },
        pulseDot: {
          '0%, 100%': { opacity: '1', transform: 'scale(1)' },
          '50%':       { opacity: '0.5', transform: 'scale(0.85)' },
        },
      },
    },
  },
  plugins: [require('tailwindcss-animate')],
}
