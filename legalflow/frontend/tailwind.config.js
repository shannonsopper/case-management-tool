/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,jsx}"
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#185FA5',
          light: '#E6F1FB',
          50: '#E6F1FB',
          100: '#CCE3F7',
          200: '#99C7EF',
          300: '#66ABE7',
          400: '#338FDF',
          500: '#185FA5',
          600: '#134C84',
          700: '#0E3963',
          800: '#0A2642',
          900: '#051321'
        },
        success: {
          DEFAULT: '#3B6D11',
          light: '#EAF3DE'
        },
        warning: {
          DEFAULT: '#854F0B',
          light: '#FAEEDA'
        },
        critical: {
          DEFAULT: '#A32D2D',
          light: '#FCEBEB'
        },
        neutral: {
          DEFAULT: '#5F5E5A',
          light: '#F1EFE8'
        },
        lila: {
          DEFAULT: '#534AB7',
          light: '#EEEDFE'
        }
      },
      animation: {
        'pulse-slow': 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite'
      }
    }
  },
  plugins: [
    require('@tailwindcss/forms')
  ]
};
