/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        bgDark: '#0D0D0F',
        cardDark: '#16161A',
        destaque: 'var(--cor-destaque)',
      },
    },
  },
  plugins: [],
};
