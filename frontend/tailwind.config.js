/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        navy: {
          950: '#070C1E',
          900: '#0B132B',
          800: '#1C2541',
          700: '#2A365D',
          600: '#3A4B7C',
        },
        purple: {
          950: '#1E0638',
          900: '#2E1065',
          800: '#3B0764',
          700: '#4C1D95',
          600: '#6D28D9',
          500: '#8B5CF6',
          400: '#A78BFA',
          100: '#EDE9FE',
          50: '#F5F3FF',
        },
        mint: {
          400: '#34D399',
          500: '#10B981',
          600: '#059669',
          accent: '#00F5D4',
        },
        amber: {
          400: '#FBBF24',
          500: '#F59E0B',
          600: '#D97706',
        },
        lavender: {
          50: '#FAF8FF',
          100: '#F3EEFF',
          200: '#E7DCFF',
          300: '#D5C4FC',
        }
      },
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        'card': '0 4px 20px -2px rgba(15, 23, 42, 0.06), 0 2px 6px -1px rgba(15, 23, 42, 0.04)',
        'card-hover': '0 10px 25px -3px rgba(76, 29, 149, 0.1), 0 4px 10px -2px rgba(76, 29, 149, 0.05)',
        'glow-mint': '0 0 20px -3px rgba(16, 185, 129, 0.35)',
        'glow-purple': '0 0 25px -3px rgba(139, 92, 246, 0.35)',
      }
    },
  },
  plugins: [],
}
