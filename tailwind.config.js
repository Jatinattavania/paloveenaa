/** @type {import('tailwindcss').Config} */
// Design tokens – warm ivory, sand and espresso ("Where grace meets style").
module.exports = {
  content: ['./website/**/*.html', './src/js/**/*.js', './src/templates/**/*.mjs'],
  theme: {
    extend: {
      colors: {
        // Espresso brown – buttons, accents, dark cards
        brand: { DEFAULT: '#4A2C24', dark: '#36201A', light: '#F1E7DD' },
        ink: '#2A1F1B', // headings & strong text
        muted: '#6E625B', // body text
        ivory: '#FAF7F2', // page background
        soft: '#F3ECE4', // alternate sections
        sand: '#E9DED4', // panels / image frames
        line: '#E5DAD0', // hairlines & borders
        taupe: '#8A7A70', // eyebrows & small labels
        gold: { DEFAULT: '#A9824F', light: '#D9BD8E' }, // from the logo – used sparingly as an accent
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'Segoe UI', 'Helvetica', 'Arial', 'sans-serif'],
        serif: ['Newsreader', 'Georgia', 'Cambria', '"Times New Roman"', 'serif'],
      },
      maxWidth: { site: '1200px' },
      borderRadius: { '4xl': '2rem', '5xl': '2.5rem', frame: '3px' }, // frame = every photo on the site
      boxShadow: {
        card: '0 24px 60px -32px rgba(74, 44, 36, 0.28)',
        lift: '0 30px 70px -30px rgba(74, 44, 36, 0.38)',
        soft: '0 10px 30px -18px rgba(74, 44, 36, 0.25)',
      },
      letterSpacing: { eyebrow: '0.32em' },
      keyframes: {
        marquee: { from: { transform: 'translateX(0)' }, to: { transform: 'translateX(-50%)' } },
        rise: { from: { opacity: '0', transform: 'translateY(22px)' }, to: { opacity: '1', transform: 'none' } },
        fade: { from: { opacity: '0' }, to: { opacity: '1' } },
      },
      animation: {
        marquee: 'marquee 40s linear infinite',
        'marquee-slow': 'marquee 70s linear infinite',
        rise: 'rise 0.9s cubic-bezier(0.22, 1, 0.36, 1) both',
        fade: 'fade 1.2s ease both',
      },
      transitionTimingFunction: { silk: 'cubic-bezier(0.22, 1, 0.36, 1)' },
    },
  },
  plugins: [],
};
