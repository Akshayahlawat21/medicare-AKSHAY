/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#eefaf6',
          100: '#d5f2e8',
          200: '#aee5d3',
          500: '#109677',
          600: '#0b785f',
          700: '#095f4c',
          800: '#084b3d',
          900: '#06332a',
        },
      },
    },
  },
  plugins: [],
};
