/** @type {import('tailwindcss').Config} */
// One accent, two neutrals, one family. The previous theme carried five
// blues, three golds, fourteen named animations ("holographic-trace",
// "glow-breathe", "data-stream") and two typefaces chosen by default. A
// restrained palette is what lets the car and the photographs carry colour.
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        night: { DEFAULT: '#0B0C0E', 2: '#121417', 3: '#1A1D21' },
        paper: {
          DEFAULT: '#ECEBE6',
          80: 'rgba(236,235,230,0.80)',
          60: 'rgba(236,235,230,0.60)',
          40: 'rgba(236,235,230,0.40)',
          20: 'rgba(236,235,230,0.20)',
          12: 'rgba(236,235,230,0.12)',
          6: 'rgba(236,235,230,0.06)',
        },
        // The blue of the wings mark. Used for one thing at a time.
        signal: { DEFAULT: '#3D7BFF', soft: 'rgba(61,123,255,0.16)' },
      },
      fontFamily: {
        sans: ['Archivo', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      maxWidth: { frame: '1440px' },
    },
  },
  plugins: [],
};
