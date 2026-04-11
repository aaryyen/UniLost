/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        navy: {
          light: '#1e3a8a',
          DEFAULT: '#0f172a',
          dark: '#020617',
        },
        midnight: {
          light: '#334155',
          DEFAULT: '#1e293b',
          dark: '#0f172a',
        }
      }
    },
  },
  plugins: [],
}
