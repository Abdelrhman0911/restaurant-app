/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      fontFamily: { sans: ['Cairo', 'sans-serif'] },
      animation: {
        'slide-in': 'slideIn 0.3s ease',
      }
    },
  },
  plugins: [],
};
