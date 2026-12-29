/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#F7F8FA',
          100: '#F1F3F5',
          200: '#E5E7EB',
          300: '#CED4DA',
          400: '#6C757D',
          500: '#343A40',
          600: '#343A40',
          700: '#495057',
          800: '#495057',
          900: '#343A40',
          950: '#495057',
        },
        navy: {
          700: '#6C757D',
          800: '#495057',
          900: '#343A40',
          950: '#495057',
        },
        accent: {
          yellow: '#FFF4CC',
        },
        surface: {
          bg: '#F7F8FA',
          border: '#E5E7EB',
          text: '#343A40',
          muted: '#6C757D',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
