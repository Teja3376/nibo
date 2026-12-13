// The single source of design values. NativeWind (tailwind.config.ts) and StyleSheet both read this file.
export const colors = {
  night: '#141012',
  ink: '#f4f1ea',
  soft: '#c3c6cc',
  glass: 'rgba(24,29,39,0.72)',
  solid: '#202632',
  line: 'rgba(255,255,255,0.13)',
  accent: '#ffc46b',
  onAccent: '#231703',
  listen: '#6fe3c4',
  danger: '#ff9d8f',
} as const;
export const radius = { sm: 12, md: 18, lg: 24, pill: 999 } as const;
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 } as const;
export const motion = { fast: 140, base: 320 } as const;
