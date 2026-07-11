// Dark "modern tactical" theme, following apex-survival's aesthetic.
export const theme = {
  colors: {
    bg: '#0b0f0c',
    surface: '#121a14',
    surfaceAlt: '#18231b',
    border: '#243528',
    text: '#e8f0e9',
    textDim: '#8fa697',
    accent: '#5dd97c', // WildPal green
    accentDim: '#2c5e3b',
    amber: '#e8b04b', // recoveries / warnings
    red: '#e35d5d', // emergencies / red flags
    blue: '#5da9e3', // online / cloud brain
    online: '#5da9e3',
    offline: '#5dd97c',
  },
  spacing: (n: number) => n * 4,
  radius: { sm: 6, md: 10, lg: 16 },
  font: {
    mono: 'monospace',
    size: { xs: 11, sm: 13, md: 15, lg: 18, xl: 24 },
  },
} as const;

export type Theme = typeof theme;
