/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // jiaoshi.html / 原设计主色
        brand: {
          DEFAULT: '#4A6CF7',
          page: '#F5F7FA',
          line: '#E5E7EB',
          pill: '#E8EDFF',
          pillHover: '#F0F4FF',
          text: '#333333',
          muted: '#666666',
        },
      },
      fontFamily: {
        sans: [
          '-apple-system',
          'BlinkMacSystemFont',
          'Segoe UI',
          'Roboto',
          'Helvetica Neue',
          'PingFang SC',
          'Arial',
          'sans-serif',
        ],
      },
    },
  },
  plugins: [],
};
