import type { Config } from 'tailwindcss'

const config: Config = {
  darkMode: 'class',
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  safelist: [
    // Dynamic severity/status classes used in runtime string interpolation
    'text-brand', 'text-danger', 'text-warning', 'text-info', 'text-secondary', 'text-tertiary', 'text-primary',
    'bg-brand-dim', 'bg-danger-dim', 'bg-warning-dim', 'bg-info-dim',
    'border-brand', 'border-danger', 'border-warning', 'border-info',
    { pattern: /bg-(brand|danger|warning|info|surface)-(dim|panel|card|elevated|border)/ },
    { pattern: /text-(brand|danger|warning|info|primary|secondary|tertiary)/ },
    { pattern: /border-(brand|danger|warning|info|surface)/ },
  ],
  theme: {
    extend: {
      colors: {
        // Brand — mapped to CSS variable so it works with opacity modifiers (bg-brand/10)
        brand: {
          DEFAULT: 'var(--brand)',
          dim: 'var(--brand-dim)',
          50:  '#E6FFF9',
          100: '#B3FFEe',
          200: '#66FFD9',
          300: '#00FFD0',
          400: '#00D4AA',
          500: '#00A886',
          600: '#007D63',
        },
        // Surface tokens — named to match CSS vars
        surface: {
          base:         'var(--surface-base)',
          elevated:     'var(--surface-elevated)',
          card:         'var(--surface-card)',
          'card-hover': 'var(--surface-card-hover)',
          panel:        'var(--surface-panel)',
          border:       'var(--surface-border)',
          'border-hover': 'var(--surface-border-hover)',
        },
        // Semantic — hex so opacity modifiers (bg-danger/10) work correctly
        danger:  { DEFAULT: '#FF6B6B', dim: 'rgba(255,107,107,0.12)' },
        warning: { DEFAULT: '#FFB84D', dim: 'rgba(255,184,77,0.12)' },
        info:    { DEFAULT: '#4DA9FF', dim: 'rgba(77,169,255,0.12)' },
        success: { DEFAULT: '#00D4AA', dim: 'rgba(0,212,170,0.12)' },
      },
      textColor: {
        primary:   'var(--text-primary)',
        secondary: 'var(--text-secondary)',
        tertiary:  'var(--text-tertiary)',
      },
      fontFamily: {
        sans: ['var(--font-geist-sans)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-geist-mono)', 'JetBrains Mono', 'monospace'],
      },
      fontSize: {
        '2xs': ['10px', { lineHeight: '14px' }],
        xs:    ['11px', { lineHeight: '16px' }],
        sm:    ['12px', { lineHeight: '18px' }],
        base:  ['13px', { lineHeight: '20px' }],
        md:    ['14px', { lineHeight: '22px' }],
        lg:    ['16px', { lineHeight: '24px' }],
        xl:    ['18px', { lineHeight: '28px' }],
        '2xl': ['20px', { lineHeight: '30px' }],
        '3xl': ['24px', { lineHeight: '36px' }],
        '4xl': ['32px', { lineHeight: '44px' }],
      },
      borderRadius: {
        sm:   '4px',
        DEFAULT: '6px',
        md:   '8px',
        lg:   '10px',
        xl:   '12px',
        '2xl':'16px',
      },
      boxShadow: {
        glow: '0 0 20px rgba(0,212,170,0.15)',
        card: '0 1px 3px rgba(0,0,0,0.4)',
      },
      animation: {
        'pulse-slow':   'pulse 3s ease-in-out infinite',
        'fade-in':      'fadeIn 0.3s ease-out',
        'slide-in':     'slideIn 0.2s ease-out',
        'ring-expand':  'ringExpand 2s ease-out infinite',
      },
      keyframes: {
        fadeIn:     { '0%': { opacity: '0', transform: 'translateY(4px)' }, '100%': { opacity: '1', transform: 'translateY(0)' } },
        slideIn:    { '0%': { transform: 'translateX(-8px)', opacity: '0' }, '100%': { transform: 'translateX(0)', opacity: '1' } },
        ringExpand: { '0%': { transform: 'scale(1)', opacity: '0.8' }, '100%': { transform: 'scale(3)', opacity: '0' } },
      },
    },
  },
  plugins: [],
}

export default config
