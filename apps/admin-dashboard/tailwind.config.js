/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        saffron: '#E07B39',
        forest: '#2D6A4F',
        cream: '#FDF6EC',
      },
    },
  },
  plugins: [],
};
