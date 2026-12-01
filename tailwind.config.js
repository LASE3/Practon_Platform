/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        'deep-navy': '#0F1632', navy: '#16203B', 'navy-medium': '#152344',
        'brand-orange': '#FA6428', 'bright-orange': '#FC592D', coral: '#FA453F',
        'hot-coral': '#FD3846', 'success-green': '#45835D', 'success-light': '#68AE83',
        'progress-orange': '#FA6428',
        'error-coral': '#FA453F', 'progress-orange': '#FA6428', white: '#FFFFFF',
        'off-white': '#F7F8FA', 'light-gray': '#E8EAEC', 'mid-gray': '#CACACD',
        'ui-gray': '#7E7F88', 'dark-gray': '#5F5F61'
      },
      borderRadius: { sm: '6px', DEFAULT: '10px', md: '12px', lg: '16px', xl: '24px', full: '9999px' },
      spacing: { 'gutter-xs': '4px', 'gutter-sm': '8px', 'gutter-md': '16px', 'gutter-lg': '24px', 'gutter-xl': '32px', section: '48px', 'page-margin': '24px' },
      fontFamily: {
        display: ['Inter', 'sans-serif'], headline: ['Inter', 'sans-serif'], title: ['Inter', 'sans-serif'],
        body: ['Inter', 'sans-serif'], label: ['Inter', 'sans-serif'], mono: ['JetBrains Mono', 'monospace']
      },
      fontSize: {
        'display-md': ['36px', { lineHeight: '44px', letterSpacing: '-.75px', fontWeight: '700' }],
        'display-md-mobile': ['28px', { lineHeight: '36px', letterSpacing: '-.5px', fontWeight: '700' }],
        'headline-lg': ['24px', { lineHeight: '32px', letterSpacing: '-.4px', fontWeight: '700' }],
        'headline-md': ['20px', { lineHeight: '28px', letterSpacing: '-.25px', fontWeight: '600' }],
        'title-md': ['16px', { lineHeight: '24px', fontWeight: '600' }],
        'body-md': ['14px', { lineHeight: '22px' }], 'body-sm': ['13px', { lineHeight: '20px' }],
        'label-lg': ['14px', { lineHeight: '20px', fontWeight: '600' }],
        'label-sm': ['12px', { lineHeight: '16px', letterSpacing: '.4px', fontWeight: '600' }],
        'mono-sm': ['12px', { lineHeight: '18px', fontWeight: '500' }]
      },
      transitionDuration: { 'state-change': '150ms' },
      transitionTimingFunction: { 'state-change': 'ease-out' }
    }
  },
  plugins: []
};


