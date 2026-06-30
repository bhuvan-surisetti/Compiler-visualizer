/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Brand
        primary: '#3B82F6',
        'primary-dark': '#1D4ED8',
        'primary-light': '#60A5FA',
        // Status
        success: '#10B981',
        error: '#EF4444',
        warning: '#F59E0B',
        // Dark theme backgrounds
        bg: {
          base:    '#0d1117',
          surface: '#161b22',
          card:    '#1c2128',
          border:  '#30363d',
          hover:   '#21262d',
        },
        // Text
        text: {
          primary:   '#e6edf3',
          secondary: '#8b949e',
          muted:     '#6e7681',
          accent:    '#58a6ff',
        },
        // Token type colors
        token: {
          keyword:    '#ff7b72',
          identifier: '#79c0ff',
          constant:   '#a5d6ff',
          operator:   '#ff9a6c',
          separator:  '#8b949e',
          comment:    '#6e7681',
        },
        // AST node colors
        ast: {
          function:   '#3B82F6',
          statement:  '#6B7280',
          control:    '#F59E0B',
          operator:   '#EF4444',
          identifier: '#10B981',
          constant:   '#06B6D4',
          type:       '#A78BFA',
          call:       '#F97316',
          program:    '#8B5CF6',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'Menlo', 'monospace'],
      },
      backdropBlur: {
        xs: '2px',
      },
      boxShadow: {
        glass: '0 4px 24px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.05)',
        glow:  '0 0 20px rgba(59,130,246,0.4)',
        'glow-green': '0 0 20px rgba(16,185,129,0.4)',
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'glow':       'glow 2s ease-in-out infinite alternate',
        'slide-up':   'slideUp 0.3s ease-out',
        'fade-in':    'fadeIn 0.4s ease-out',
      },
      keyframes: {
        glow: {
          from: { boxShadow: '0 0 10px rgba(59,130,246,0.3)' },
          to:   { boxShadow: '0 0 30px rgba(59,130,246,0.7)' },
        },
        slideUp: {
          from: { opacity: '0', transform: 'translateY(12px)' },
          to:   { opacity: '1', transform: 'translateY(0)' },
        },
        fadeIn: {
          from: { opacity: '0' },
          to:   { opacity: '1' },
        },
      },
    },
  },
  plugins: [],
}
