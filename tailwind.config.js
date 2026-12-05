/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        burgundy: {
          500: '#250D13',
          600: '#1d090e',
        },
        wine: {
          500: '#641917',
          600: '#4c1212',
          700: '#390d0f',
        },
        ivory: {
          50: '#fffdf9',
          100: '#F2EADF',
          200: '#e9dfd1',
        },
        stone: {
          300: '#ded6c8',
          400: '#C9BFAD',
          500: '#b4a895',
        },
        camel: {
          400: '#d8b581',
          500: '#C69E6A',
          600: '#a97e4d',
        },
        majorelle: {
          500: '#6050DC',
          600: '#4c3dbe',
          700: '#3b2e9c',
        },
        softBlack: {
          400: '#6d625b',
          500: '#514841',
          600: '#29231F',
          700: '#201b18',
          800: '#171311',
        },
      },
      fontFamily: {
        display: ['Cormorant Garamond', 'Georgia', 'serif'],
        body: ['Jost', 'system-ui', 'sans-serif'],
      },
      letterSpacing: {
        widest2: '0.28em',
      },
    },
  },
  plugins: [],
};
