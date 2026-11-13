import { Platform, useColorScheme } from 'react-native';
import { useSystemReducedMotion } from './hooks/use-system-reduced-motion';
import { useApp } from './state/app-state';

export const palette = {
  light: {
    background: '#FCFCFA', surface: '#F2F3F0', elevated: '#FFFFFF', ink: '#1D211E',
    muted: '#6B706A', border: '#E3E6DF', accent: '#20241F', accentHover: '#3B413A', accentSoft: '#E9EDE5',
    onAccent: '#FFFFFF', userBubble: '#007AFF', onUserBubble: '#FFFFFF', agentBubble: '#E9E9EB', focus: '#20241F', warm: '#98712D', danger: '#B2433B', success: '#487258',
  },
  dark: {
    background: '#171A18', surface: '#232723', elevated: '#292E29', ink: '#F4F5F0',
    muted: '#A9AEA4', border: '#363C35', accent: '#F1F3EB', accentHover: '#DDE3D7', accentSoft: '#30372E',
    onAccent: '#1C211B', userBubble: '#0A84FF', onUserBubble: '#FFFFFF', agentBubble: '#2C2C2E', focus: '#F3F3EE', warm: '#D8B579', danger: '#E9A293', success: '#A4C69E',
  },
} as const;

export type Colors = (typeof palette)[keyof typeof palette];
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, huge: 48 } as const;
export const radius = { sm: 8, md: 14, message: 18, lg: 22 } as const;
export const type = { small: 13, body: 16, lead: 19, title: 28, hero: 28 } as const;
export const lineHeight = { small: 20, body: 26, lead: 30, title: 42, hero: 42 } as const;
export const font = 'Anu Arabic';
export const messageFont = Platform.select({
  ios: 'System',
  web: '-apple-system, BlinkMacSystemFont, "SF Arabic", "Anu Arabic", sans-serif',
  default: font,
});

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
