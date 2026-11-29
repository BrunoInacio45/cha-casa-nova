import type { Config } from 'tailwindcss';
import forms from '@tailwindcss/forms';
import containerQueries from '@tailwindcss/container-queries';

/**
 * Tokens copiados 1:1 do protótipo Stitch (referencia-stitch/*.html e o design system).
 * As cores mantêm o prefixo "light-" usado nas telas do Stitch para preservar as classes.
 * Única adaptação: as fontes vêm dos pacotes @fontsource-variable (self-host), não do Google Fonts.
 */
const config: Config = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        'light-primary': '#435849',
        'light-on-primary': '#FFFFFF',
        'light-primary-container': '#5B7060',
        'light-on-primary-container': '#DBF3DF',
        'light-secondary': '#586059',
        'light-on-secondary': '#FFFFFF',
        'light-secondary-container': '#DCE5DB',
        'light-on-secondary-container': '#2A322C',
        'light-tertiary': '#694B4E',
        'light-on-tertiary': '#FFFFFF',
        'light-tertiary-container': '#FFE7E9',
        'light-on-tertiary-container': '#43292D',
        'light-error': '#BA1A1A',
        'light-on-error': '#FFFFFF',
        'light-error-container': '#FFDAD6',
        'light-on-error-container': '#93000A',
        'light-background': '#FBF9F6',
        'light-on-background': '#1B1C1A',
        'light-surface': '#FBF9F6',
        'light-surface-dim': '#DBDAD7',
        'light-surface-bright': '#FFFFFF',
        'light-surface-container-lowest': '#FFFFFF',
        'light-surface-container-low': '#F5F3F1',
        'light-surface-container': '#EFEEEB',
        'light-surface-container-high': '#E9E8E5',
        'light-surface-container-highest': '#E4E2E0',
        'light-on-surface': '#1B1C1A',
        'light-surface-variant': '#DFE4DD',
        'light-on-surface-variant': '#434843',
        'light-outline': '#737873',
        'light-outline-variant': '#C3C8C1',
        'light-inverse-surface': '#30312F',
        'light-inverse-on-surface': '#F2F0EE',
        'light-inverse-primary': '#B5CCB9'
      },
      borderRadius: {
        sm: '6px',
        DEFAULT: '10px',
        md: '12px',
        lg: '16px',
        xl: '24px',
        full: '9999px'
      },
      spacing: {
        'gutter-xs': '4px',
        'gutter-sm': '8px',
        'gutter-md': '16px',
        'gutter-lg': '24px',
        'gutter-xl': '32px',
        section: '48px',
        'page-margin': '20px'
      },
      fontFamily: {
        display: ['"Instrument Sans Variable"', '"Instrument Sans"', 'sans-serif'],
        headline: ['"Instrument Sans Variable"', '"Instrument Sans"', 'sans-serif'],
        title: ['"Instrument Sans Variable"', '"Instrument Sans"', 'sans-serif'],
        body: ['"Manrope Variable"', 'Manrope', 'sans-serif'],
        label: ['"Manrope Variable"', 'Manrope', 'sans-serif'],
        mono: ['"Source Code Pro Variable"', '"Source Code Pro"', 'monospace'],
      },
      fontSize: {
        'display-lg': [
          '56px',
          {
            lineHeight: '62px',
            letterSpacing: '-1.5px',
            fontWeight: '700'
          }
        ],
        'display-lg-mobile': [
          '32px',
          {
            lineHeight: '38px',
            letterSpacing: '-0.75px',
            fontWeight: '700'
          }
        ],
        'display-md': [
          '40px',
          {
            lineHeight: '46px',
            letterSpacing: '-0.75px',
            fontWeight: '700'
          }
        ],
        'display-md-mobile': [
          '28px',
          {
            lineHeight: '34px',
            letterSpacing: '-0.5px',
            fontWeight: '700'
          }
        ],
        'headline-lg': [
          '28px',
          {
            lineHeight: '36px',
            letterSpacing: '-0.25px',
            fontWeight: '600'
          }
        ],
        'headline-md': [
          '22px',
          {
            lineHeight: '28px',
            letterSpacing: '-0.15px',
            fontWeight: '600'
          }
        ],
        'title-lg': [
          '18px',
          {
            lineHeight: '24px',
            letterSpacing: '0px',
            fontWeight: '600'
          }
        ],
        'title-md': [
          '16px',
          {
            lineHeight: '22px',
            letterSpacing: '0px',
            fontWeight: '600'
          }
        ],
        'body-lg': [
          '16px',
          {
            lineHeight: '26px',
            letterSpacing: '0px',
            fontWeight: '400'
          }
        ],
        'body-md': [
          '14px',
          {
            lineHeight: '22px',
            letterSpacing: '0px',
            fontWeight: '400'
          }
        ],
        'label-lg': [
          '14px',
          {
            lineHeight: '20px',
            letterSpacing: '0.1px',
            fontWeight: '600'
          }
        ],
        'label-md': [
          '12px',
          {
            lineHeight: '16px',
            letterSpacing: '0.2px',
            fontWeight: '600'
          }
        ],
        'label-sm': [
          '11px',
          {
            lineHeight: '14px',
            letterSpacing: '0.3px',
            fontWeight: '500'
          }
        ],
        'mono-md': [
          '14px',
          {
            lineHeight: '20px',
            letterSpacing: '0px',
            fontWeight: '500'
          }
        ]
      },
      transitionDuration: {
        'state-change': '150ms',
        'surface-enter': '240ms',
        'surface-exit': '160ms'
      },
      transitionDelay: {
        'state-change': '0ms',
        'surface-enter': '0ms',
        'surface-exit': '0ms'
      },
      transitionTimingFunction: {
        'state-change': 'ease-out',
        'surface-enter': 'cubic-bezier(0.2, 0, 0, 1)',
        'surface-exit': 'cubic-bezier(0.3, 0, 1, 1)'
      },
    },
  },
  plugins: [forms, containerQueries],
};

export default config;
