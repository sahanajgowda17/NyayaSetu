/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          950: '#071A31',
          900: '#0B2545',
          800: '#13345B',
          700: '#1D4473',
          600: '#2E5B8E',
          100: '#E8EEF5',
          50: '#F2F5F9',
        },
        ivory: {
          50: '#FCFBF8',
          100: '#FAF8F4',
          200: '#F2EDE4',
          300: '#E5DDD0',
          400: '#CFC4B0',
        },
        gold: {
          700: '#7D5C1E',
          600: '#9E772C',
          500: '#B48A3E',
          200: '#E8D8B3',
          100: '#F5EFE0',
        },
        ink: {
          900: '#17202E',
          700: '#334155',
          600: '#4A5568',
          500: '#5F6C7B',
        },
        civic: {
          saffron: '#C26D27',
          green: '#1E6040',
          'green-soft': '#ECFDF3',
          'green-text': '#14532D',
          amber: '#92400E',
          'amber-soft': '#FFFBEB',
          red: '#991B1B',
          'red-soft': '#FEF2F2',
        },
      },
      fontFamily: {
        sans: [
          'Inter',
          'Noto Sans Kannada',
          'Noto Sans Devanagari',
          'system-ui',
          '-apple-system',
          'Segoe UI',
          'sans-serif',
        ],
        serif: [
          'Source Serif 4',
          'Noto Sans Kannada',
          'Noto Sans Devanagari',
          'Georgia',
          'serif',
        ],
      },
      boxShadow: {
        civic: '0 1px 2px rgba(7, 26, 49, 0.06), 0 1px 3px rgba(7, 26, 49, 0.04)',
        'civic-md': '0 4px 12px rgba(7, 26, 49, 0.08)',
      },
    },
  },
  plugins: [],
};
