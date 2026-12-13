import type { Config } from 'tailwindcss';
import { colors, radius } from './src/theme/tokens';

export default {
  content: ['./src/**/*.{ts,tsx}'],
  presets: [require('nativewind/preset')],
  darkMode: 'class',
  theme: { extend: { colors, borderRadius: { sm: `${radius.sm}px`, md: `${radius.md}px`, lg: `${radius.lg}px` } } },
} satisfies Config;
