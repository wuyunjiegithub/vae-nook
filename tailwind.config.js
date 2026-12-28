/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        serif: ['"Noto Serif SC"', '"Songti SC"', '"STSong"', 'Georgia', 'serif'],
        sans: ['"Noto Sans SC"', '"PingFang SC"', '"Microsoft YaHei"', 'system-ui', 'sans-serif'],
      },
      colors: {
        midnight: {
          950: '#070b14',
          900: '#0d1424',
          800: '#162038',
        },
        amberwarm: {
          300: '#fcd38a',
          400: '#f5b855',
          500: '#e29632',
        },
      },
    },
  },
  plugins: [],
};
