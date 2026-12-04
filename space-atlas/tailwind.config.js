/**
 * Design tokens: the few colours, sizes and corners the whole app is built from.
 * Use these names instead of writing a colour or a pixel size inside a screen.
 * (The drawings of planets and characters keep their own colours.)
 */
/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: { nunito: ['Nunito', 'system-ui', 'sans-serif'] },
      colors: {
        space: {
          /** the app's background, behind everything */
          night: '#050818',
          /** full-screen game and menu backgrounds */
          deep: '#0a0d2c',
          /** game boards */
          board: '#070a22',
          /** sleep and darkest overlays */
          black: '#03040f',
          /** bedtime dimming */
          dusk: '#020617',
        },
      },
      fontSize: {
        /** the smallest text in the app: badges and small captions (was 9–11 px in places) */
        caption: ['12px', { lineHeight: '1.2' }],
      },
      borderRadius: {
        card: '2rem',
      },
    },
  },
  plugins: [],
}
