const defaultTheme = require('tailwindcss/defaultTheme');

module.exports = {
  darkMode: 'class',
  content: ['./public/*.html', './public/js/*.js'],
  theme: {
    extend: {
      // The personal workspace is written with pink classes and shown in the app green
      colors: { pink: { 50: '#eef8f5', 100: '#d8f0e9', 200: '#b3e2d5', 300: '#8fdcc7', 400: '#5fe0bd', 500: '#168a7a', 600: '#12796f', 700: '#0f5c57', 800: '#0c4f4c', 900: '#0b3b40', 950: '#08262d' } },
      // First in the list so no browser picks its own Malayalam font. The file only covers
      // Malayalam letters (see @font-face in style.css), so English text keeps the system font.
      fontFamily: { sans: ['"Noto Sans Malayalam App"', ...defaultTheme.fontFamily.sans] }
    }
  }
};
