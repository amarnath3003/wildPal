// Tactical theme for the WildPal RN shell.
export const theme = {
  colors: {
    bg: '#0e0e0e',
    bgAlt: '#090909',
    surface: '#131313',
    surfaceAlt: '#1a1a1a',
    surfaceHi: '#20201f',
    surfaceMax: '#262626',
    border: '#484847',
    borderSoft: 'rgba(118, 117, 117, 0.22)',
    text: '#ffffff',
    textDim: '#adaaaa',
    textMute: '#767575',
    accent: '#f3ffca',
    accentStrong: '#9df197',
    accentDim: '#516700',
    amber: '#ffb86b',
    red: '#ff7351',
    redDim: '#b92902',
    blue: '#82b8ff',
    online: '#82b8ff',
    offline: '#9df197',
    shadow: 'rgba(0, 0, 0, 0.35)',
  },
  spacing: (n: number) => n * 4,
  radius: { sm: 6, md: 10, lg: 16, xl: 24, pill: 999 },
  font: {
    mono: 'monospace',
    size: { xs: 11, sm: 13, md: 15, lg: 18, xl: 24, xxl: 34 },
  },
} as const;

export type Theme = typeof theme;
