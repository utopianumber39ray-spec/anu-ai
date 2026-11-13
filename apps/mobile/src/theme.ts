import { useColorScheme } from 'react-native';
import { useSystemReducedMotion } from './hooks/use-system-reduced-motion';
import { useApp } from './state/app-state';

export const palette = {
  light: {
    background: '#FFFFFF', surface: '#F6F6F4', elevated: '#FFFFFF', ink: '#20211F',
    muted: '#73756F', border: '#E8E8E3', accent: '#20211F', accentHover: '#3A3C37', accentSoft: '#EEEFEA',
    onAccent: '#FFFFFF', userBubble: '#EDF2E9', focus: '#20211F', warm: '#98712D', danger: '#B2433B', success: '#487258',
  },
  dark: {
    background: '#191A18', surface: '#242522', elevated: '#2B2C29', ink: '#F3F3EE',
    muted: '#A5A79E', border: '#363832', accent: '#F1F2EC', accentHover: '#DCDED6', accentSoft: '#30322C',
    onAccent: '#1C1D1A', userBubble: '#30392B', focus: '#F3F3EE', warm: '#D8B579', danger: '#E9A293', success: '#A4C69E',
  },
} as const;

export type Colors = (typeof palette)[keyof typeof palette];
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, huge: 48 } as const;
export const radius = { sm: 8, md: 14, lg: 22 } as const;
export const type = { small: 13, body: 16, lead: 19, title: 28, hero: 28 } as const;
export const lineHeight = { small: 20, body: 26, lead: 30, title: 42, hero: 42 } as const;
export const font = 'Anu Arabic';

export function useTheme(): { colors: Colors; dark: boolean; reducedMotion: boolean } {
  const system = useColorScheme();
  const systemReducedMotion = useSystemReducedMotion();
  const { bootstrap } = useApp();
  const preference = bootstrap?.settings.theme ?? 'system';
  const dark = preference === 'dark' || (preference === 'system' && system === 'dark');
  return { colors: dark ? palette.dark : palette.light, dark, reducedMotion: Boolean(systemReducedMotion || bootstrap?.settings.reducedMotion) };
}

export function statusColor(status: string, colors: Colors) {
  if (status === 'failed') return colors.danger;
  if (status === 'completed') return colors.success;
  if (status === 'cancelled') return colors.muted;
  return colors.warm;
}

export const statusLabel: Record<string, string> = {
  queued: 'في الانتظار', running: 'يعمل الآن', completed: 'اكتملت', failed: 'تعثرت', cancelled: 'توقفت',
};
