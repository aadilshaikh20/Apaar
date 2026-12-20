export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: { sans: ['"Public Sans"', 'system-ui', 'sans-serif'] },
      colors: { ink: '#16243A', paper: '#EDF0F3', rule: '#CBD3DC', accent: { DEFAULT: '#0B6E6E', dark: '#084F4F', soft: '#DCEFEE' }, signal: { DEFAULT: '#B4540A', soft: '#FBE9D7' }, danger: { DEFAULT: '#A61E2E', soft: '#F8DDE0' } },
    },
  },
  plugins: [],
};
