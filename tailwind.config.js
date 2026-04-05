/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Poppins', 'Inter', 'sans-serif'],
      },
      colors: {
        brand: {
          primary: '#0F0F2D',
          accent: '#2ED3B7',
          button: '#34D399',
          background: '#F7F7F8',
          textSecondary: '#6B7280',
        },
      },
    },
  },
  plugins: [],
};
