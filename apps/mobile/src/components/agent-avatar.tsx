import { useEffect, useId } from 'react';
import { StyleSheet } from 'react-native';
import Svg, { Defs, Ellipse, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import type { AgentShape } from '@anu/shared';
import { useApp } from '../state/app-state';
import { useTheme } from '../theme';

function channelColor(hex: string, amount: number) {
  const value = hex.replace('#', '');
  if (!/^[\da-f]{6}$/i.test(value)) return hex;
  const channels = [0, 2, 4].map(index => parseInt(value.slice(index, index + 2), 16));
  return `#${channels.map(channel => Math.round(amount >= 0 ? channel + (255 - channel) * amount : channel * (1 + amount)).toString(16).padStart(2, '0')).join('')}`;
}

function faceColor(color: string) {
  const hex = color.replace('#', '');
  if (!/^[\da-f]{6}$/i.test(hex)) return '#FFFFFF';
  const brightness = (parseInt(hex.slice(0, 2), 16) * 299 + parseInt(hex.slice(2, 4), 16) * 587 + parseInt(hex.slice(4, 6), 16) * 114) / 1000;
  return brightness > 175 ? '#403A2C' : '#FFFDF8';
}

function Body({ shape, gradient }: { shape: AgentShape; gradient: string }) {
  if (shape === 'pebble') return <Path d="M51 7C75 3 94 22 91 50C88 77 73 94 46 93C20 92 5 75 8 48C11 24 29 11 51 7Z" fill={gradient} />;
  if (shape === 'arch') return <Path d="M14 88V46C14 23 30 9 50 9S86 23 86 46V88C69 95 31 95 14 88Z" fill={gradient} />;
  if (shape === 'bloom') return <Path d="M50 9C68-5 90 9 83 29C105 34 104 64 83 70C90 92 64 105 50 89C34 105 9 90 17 69C-4 61-1 33 18 29C10 9 34-5 50 9Z" fill={gradient} />;
  if (shape === 'cube') return <Rect x={13} y={13} width={74} height={74} rx={19} fill={gradient} transform="rotate(-7 50 50)" />;
  if (shape === 'spark') return <Path d="M50 5C61 5 64 27 72 34C80 41 96 41 96 52C96 63 77 65 70 72C62 80 63 95 51 95C39 95 38 78 30 70C22 62 5 62 5 50C5 38 25 38 32 30C40 22 39 5 50 5Z" fill={gradient} />;
  return <Path d="M50 6C75 6 94 25 94 50C94 75 75 94 50 94C25 94 6 75 6 50C6 25 25 6 50 6Z" fill={gradient} />;
}

export function AgentAvatar({ id, shape, color, size = 56, working }: { id?: string; shape: AgentShape; color: string; size?: number; working?: boolean }) {
  const { reducedMotion } = useTheme();
  const { bootstrap } = useApp();
  const active = working ?? Boolean(id && bootstrap?.tasks.some(task => task.agentId === id && ['queued', 'running'].includes(task.status)));
  const lift = useSharedValue(0);
  const gradientId = `agent-${useId().replace(/:/g, '')}`;
  const eyeY = shape === 'arch' ? 40 : shape === 'bloom' ? 43 : 42;

  useEffect(() => {
    if (active && !reducedMotion) lift.value = withRepeat(withTiming(-size * 0.045, { duration: 700, easing: Easing.inOut(Easing.quad) }), -1, true);
    else { cancelAnimation(lift); lift.value = reducedMotion ? 0 : withTiming(0, { duration: 120 }); }
    return () => { cancelAnimation(lift); };
  }, [active, reducedMotion, size, lift]);

  const animatedStyle = useAnimatedStyle(() => ({ transform: [{ translateY: lift.value }] }));
  return <Animated.View pointerEvents="none" style={[styles.frame, { width: size, height: size }, animatedStyle]}>
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Defs>
        <RadialGradient id={gradientId} cx="32%" cy="23%" rx="82%" ry="82%">
          <Stop offset="0" stopColor={channelColor(color, 0.22)} />
          <Stop offset="0.52" stopColor={channelColor(color, 0.035)} />
          <Stop offset="1" stopColor={channelColor(color, -0.10)} />
        </RadialGradient>
      </Defs>
      <Body shape={shape} gradient={`url(#${gradientId})`} />
      {shape !== 'cube' && shape !== 'spark' ? <Ellipse cx={34} cy={23} rx={17} ry={8} fill="#FFFFFF" opacity={0.12} transform="rotate(-28 34 23)" /> : null}
      <Rect x={33} y={eyeY} width={8.5} height={19} rx={4.25} fill={faceColor(color)} transform={`rotate(-17 37.25 ${eyeY + 9.5})`} />
      <Rect x={58.5} y={eyeY} width={8.5} height={19} rx={4.25} fill={faceColor(color)} transform={`rotate(-17 62.75 ${eyeY + 9.5})`} />
    </Svg>
  </Animated.View>;
}

const styles = StyleSheet.create({ frame: { alignItems: 'center', justifyContent: 'center' } });
