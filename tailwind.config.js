const defaultTheme = require('tailwindcss/defaultTheme');

module.exports = {
  darkMode: 'class',
  content: ['./public/*.html', './public/js/*.js'],
  theme: {
    extend: {
      // First in the list so no browser picks its own Malayalam font. The file only covers
      // Malayalam letters (see @font-face in style.css), so English text keeps the system font.
      fontFamily: { sans: ['"Noto Sans Malayalam App"', ...defaultTheme.fontFamily.sans] }
    }
  }
};
