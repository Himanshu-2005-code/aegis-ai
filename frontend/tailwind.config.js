/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/app/**/*.{ts,tsx,js,jsx}',
    './src/components/**/*.{ts,tsx,js,jsx}',
    './public/index.html'
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        aegis: {
          surface: '#0b1020',
          surface2: '#0f1724',
          glass: 'rgba(255,255,255,0.04)',
          accent: '#43c7ff',
          accent2: '#7c3aed'
        }
      }
    }
  },
  plugins: [require('@tailwindcss/typography')],
};
