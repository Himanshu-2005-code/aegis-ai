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
          bg: '#0a0908',
          surface: '#131110',
          surface2: '#1c1916',
          glass: 'rgba(237,231,221,0.04)',
          accent: '#e8a33d',
          accent2: '#c97a2b'
        },
        // Warm off-white used in place of pure `white` for borders, hairline
        // backgrounds, and full-opacity text - keeps neutral surfaces tinted
        // to match the ink-and-paper palette instead of reading cool/blue.
        paper: '#ede7dd'
      }
    }
  },
  plugins: [require('@tailwindcss/typography')],
};
