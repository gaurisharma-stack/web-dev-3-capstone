/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#14213D',       // deep indigo, used for text and primary actions
        paper: '#F4F6FA',     // cool off-white page background
        turmeric: '#E3A008',  // single accent
        leaf: '#2F6F5E',      // success / in stock
        madder: '#B3382C',    // errors / destructive
        line: '#DCE1EA',
        mute: '#5B667A',
      },
      fontFamily: {
        display: ['"Bricolage Grotesque"', 'system-ui', 'sans-serif'],
        sans: ['"Source Sans 3"', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
