/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        oracle: {
          light: '#f4f5f7',
          dark: '#0b0f19',
          cardDark: '#121a2e',
          borderDark: '#1e293b',
          brand: '#ff5335', // Oracle style red/orange
          accent: '#38bdf8', // Cyber sky blue
          terminalBg: '#05070c',
          textMuted: '#94a3b8'
        }
      }
    },
  },
  plugins: [],
}
