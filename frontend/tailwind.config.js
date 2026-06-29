/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        charcoal: {
          900: '#0a0a0a',
          800: '#0f0f0f',
          700: '#1a1a1a',
          600: '#242424',
          500: '#2e2e2e',
          400: '#3a3a3a',
        },
        gold: '#D97706',
        cream: '#FFF8F0',
      },
      fontFamily: {
        display: ['Playfair Display', 'Georgia', 'serif'],
        body: ['Inter', 'system-ui', 'sans-serif'],
      },
      animation: {
        'fade-in':        'fadeIn 0.3s ease-in-out',
        'slide-up':       'slideUp 0.4s ease-out',
        'slide-in-right': 'slideInRight 0.3s ease-out',
        'slide-in-down':  'slideInDown 0.5s ease-out',
        'float':          'float 7s ease-in-out infinite',
        'float-slow':     'float 11s ease-in-out infinite',
        'blink':          'blink 1.1s step-end infinite',
        'glow-pulse':     'glowPulse 3s ease-in-out infinite',
      },
      keyframes: {
        fadeIn:      { '0%': { opacity: '0' }, '100%': { opacity: '1' } },
        slideUp:     { '0%': { transform: 'translateY(20px)', opacity: '0' }, '100%': { transform: 'translateY(0)', opacity: '1' } },
        slideInRight:{ '0%': { transform: 'translateX(100%)' }, '100%': { transform: 'translateX(0)' } },
        slideInDown: { '0%': { transform: 'translateY(-18px)', opacity: '0' }, '100%': { transform: 'translateY(0)', opacity: '1' } },
        float: {
          '0%, 100%': { transform: 'translateY(0px) rotate(0deg)',   opacity: '0.25' },
          '33%':       { transform: 'translateY(-18px) rotate(90deg)', opacity: '0.5'  },
          '66%':       { transform: 'translateY(-10px) rotate(180deg)', opacity: '0.35' },
        },
        blink: {
          '0%, 100%': { opacity: '1' },
          '50%':      { opacity: '0' },
        },
        glowPulse: {
          '0%, 100%': { opacity: '0.4', transform: 'scale(1)'    },
          '50%':      { opacity: '0.7', transform: 'scale(1.08)' },
        },
      },
    },
  },
  plugins: [],
}

