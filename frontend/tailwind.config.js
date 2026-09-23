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
          bg: '#07090a',
          surface: '#0d1113',
          surface2: '#131a1d',
          glass: 'rgba(214,232,222,0.04)',
          accent: '#ffb81c',
          accent2: '#ff6a1a',
          radar: '#7dff6a'
        },
        danger: '#ff4d3d',
        // Faintly green-tinted off-white used in place of pure `white` for
        // borders, hairline backgrounds, and full-opacity text - keeps
        // neutral surfaces matched to the gunmetal HUD palette.
        paper: '#e6efe9'
      }
    }
  },
  plugins: [require('@tailwindcss/typography')],
};
