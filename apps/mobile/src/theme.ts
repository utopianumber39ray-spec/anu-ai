import { useColorScheme } from 'react-native';
import { useApp } from './state/app-state';

export const palette = {
  light: {
    background: '#F4F2EB', surface: '#FCFBF7', elevated: '#FFFFFF', ink: '#202E28',
    muted: '#657069', border: '#DCDDD3', accent: '#285B47', accentSoft: '#DDE8DC',
    onAccent: '#FFFFFF', warm: '#C88357', danger: '#A44438', success: '#487258',
  },
  dark: {
    background: '#151C18', surface: '#1D2721', elevated: '#253129', ink: '#EDF0E7',
    muted: '#A5B0A5', border: '#36453A', accent: '#A4C69E', accentSoft: '#304A38',
    onAccent: '#17281D', warm: '#D89C75', danger: '#E9A293', success: '#A4C69E',
  },
} as const;

export type Colors = (typeof palette)[keyof typeof palette];
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, huge: 48 } as const;
export const radius = { sm: 8, md: 16, lg: 24 } as const;
export const type = { small: 13, body: 16, lead: 20, title: 28, hero: 40 } as const;
export const font = 'sans-serif';

export function useTheme(): { colors: Colors; dark: boolean; reducedMotion: boolean } {
  const system = useColorScheme();
  const { bootstrap } = useApp();
  const preference = bootstrap?.settings.theme ?? 'system';
  const dark = preference === 'dark' || (preference === 'system' && system === 'dark');
  return { colors: dark ? palette.dark : palette.light, dark, reducedMotion: bootstrap?.settings.reducedMotion ?? false };
}

export function statusColor(status: string, colors: Colors) {
  if (status === 'failed') return colors.danger;
  if (status === 'completed') return colors.success;
  if (status === 'cancelled') return colors.muted;
  return colors.warm;
}

export const statusLabel: Record<string, string> = {
  queued: 'في الانتظار', running: 'يعمل الآن', completed: 'مكتملة', failed: 'متعثرة', cancelled: 'متوقفة',
};
