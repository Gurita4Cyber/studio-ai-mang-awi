/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: { extend: {
    colors: {
      ink: '#0a0a0d', panel: '#121218', panel2: '#17171f', line: '#23232c',
      gold: { DEFAULT: '#c9a45c', light: '#e3c98a', dark: '#a98742' },
      cream: '#f5efe4',
    },
    fontFamily: {
      sans: ['system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      display: ['Georgia', 'Times New Roman', 'serif'],
    },
    letterSpacing: { widest2: '0.25em' },
  } },
  plugins: []
}
