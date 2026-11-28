export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: { extend: {
    colors: { ink: '#0B1530', navy: '#101C3F', paper: '#F5F6FB', line: '#E3E6F0', flow: '#5B5BF0', mint: '#12A594', amber: '#D98E04', rose: '#D6455D' },
    fontFamily: { display: ['"Bricolage Grotesque"', 'system-ui', 'sans-serif'], sans: ['Figtree', 'system-ui', 'sans-serif'] }
  } },
  plugins: []
};
