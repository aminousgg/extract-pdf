import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: {
          700: '#003366',
          600: '#005B96',
          500: '#0077B6',
          100: '#E6F1FB',
        },
        accent: {
          amber: '#F2A623',
        },
        success: '#1D9E75',
        danger: '#E24B4A',
      },
      fontFamily: {
        sans: ['Inter', 'Plus Jakarta Sans', 'sans-serif'],
      },
    },
  },
  plugins: [],
} satisfies Config;
