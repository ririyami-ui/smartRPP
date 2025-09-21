// tailwind.config.js
/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}", // Pastikan baris ini ada
  ],
  theme: {
    extend: {
      fontFamily: { // Tambahkan konfigurasi font Inter
        inter: ['Inter', 'sans-serif'],
      },
      keyframes: { // Add keyframes here
        'text-fade-in-up': {
          'from': {
            opacity: '0',
            transform: 'translateY(20px)',
          },
          'to': {
            opacity: '1',
            transform: 'translateY(0)',
          },
        },
        'text-fade-in-down': {
          'from': {
            opacity: '0',
            transform: 'translateY(-20px)',
          },
          'to': {
            opacity: '1',
            transform: 'translateY(0)',
          },
        },
        'pulse-robot': {
          '0%': {
            transform: 'scale(1)',
            boxShadow: '0 0 0 0 rgba(147, 51, 234, 0.7)',
          },
          '70%': {
            transform: 'scale(1.05)',
            boxShadow: '0 0 0 10px rgba(147, 51, 234, 0)',
          },
          '100%': {
            transform: 'scale(1)',
            boxShadow: '0 0 0 0 rgba(147, 51, 234, 0)',
          },
        },
        'fade-in-out': {
          '0%, 100%': { opacity: '0' },
          '10%, 90%': { opacity: '1' },
        },
      },
      animation: { // Add animation utilities here
        'text-fade-in-up': 'text-fade-in-up 1s ease-out forwards',
        'text-fade-in-down': 'text-fade-in-down 1s ease-out forwards',
        'button-loading-pulse': 'button-loading-pulse 1.5s infinite ease-in-out',
        'pulse-robot': 'pulse-robot 2s infinite cubic-bezier(0.66, 0, 0.34, 1)',
        'fade-in-out': 'fade-in-out 5s infinite',
      },
    },
  },
  plugins: [],
}