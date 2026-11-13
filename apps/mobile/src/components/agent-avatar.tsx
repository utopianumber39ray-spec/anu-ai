import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import type { AgentShape } from '@anu/shared';
import { useApp } from '../state/app-state';
import { useTheme } from '../theme';

const darkFace = '#242820';
const lightFace = '#F7F5EE';
const faceOffset: Record<AgentShape, number> = { orb: 0, pebble: 1, arch: 2, bloom: 1, cube: 0, spark: 1 };
const bloomPetals = [
  { left: 27, top: 1 }, { left: 49.5, top: 14 }, { left: 49.5, top: 40 },
  { left: 27, top: 53 }, { left: 4.5, top: 40 }, { left: 4.5, top: 14 },
];

function readableFace(color: string) {
  const hex = color.replace('#', '');
  if (!/^[\da-f]{6}$/i.test(hex)) return darkFace;
  const red = parseInt(hex.slice(0, 2), 16);
  const green = parseInt(hex.slice(2, 4), 16);
  const blue = parseInt(hex.slice(4, 6), 16);
  return (red * 299 + green * 587 + blue * 114) / 1000 >= 145 ? darkFace : lightFace;
}

function CharacterBody({ shape, color, unit }: { shape: AgentShape; color: string; unit: number }) {
  const solid = { backgroundColor: color };
  const highlight = [styles.detail, styles.highlight, { borderRadius: 8 * unit }];
  const shade = [styles.detail, styles.shade, { borderRadius: 8 * unit }];

  if (shape === 'bloom') return <View style={StyleSheet.absoluteFill}>
    {bloomPetals.map((position, index) => <View key={index} style={[styles.petal, solid, { left: position.left * unit, top: position.top * unit, width: 46 * unit, height: 46 * unit, borderRadius: 23 * unit }]} />)}
    <View style={[styles.petal, solid, { left: 14 * unit, top: 14 * unit, width: 72 * unit, height: 72 * unit, borderRadius: 36 * unit }]} />
    <View style={[...highlight, { left: 32 * unit, top: 12 * unit, width: 25 * unit, height: 9 * unit, transform: [{ rotate: '-32deg' }] }]} />
    <View style={[...shade, { left: 38 * unit, top: 78 * unit, width: 25 * unit, height: 8 * unit, transform: [{ rotate: '-12deg' }] }]} />
  </View>;

  if (shape === 'spark') return <View style={[StyleSheet.absoluteFill, { transform: [{ rotate: '8deg' }] }]}>
    <View style={[styles.petal, solid, { left: 28 * unit, top: 2 * unit, width: 44 * unit, height: 96 * unit, borderRadius: 22 * unit }]} />
    <View style={[styles.petal, solid, { left: 2 * unit, top: 28 * unit, width: 96 * unit, height: 44 * unit, borderRadius: 22 * unit }]} />
    <View style={[styles.petal, solid, { left: 20 * unit, top: 20 * unit, width: 60 * unit, height: 60 * unit, borderRadius: 30 * unit }]} />
    <View style={[...highlight, { left: 39 * unit, top: 13 * unit, width: 10 * unit, height: 22 * unit, transform: [{ rotate: '12deg' }] }]} />
    <View style={[...shade, { left: 43 * unit, top: 72 * unit, width: 18 * unit, height: 17 * unit }]} />
  </View>;

  if (shape === 'arch') return <View style={StyleSheet.absoluteFill}>
    <View style={[styles.petal, solid, { left: 12 * unit, top: 7 * unit, width: 76 * unit, height: 87 * unit, borderTopLeftRadius: 38 * unit, borderTopRightRadius: 38 * unit, borderBottomLeftRadius: 12 * unit, borderBottomRightRadius: 12 * unit }]} />
    <View style={[...highlight, { left: 23 * unit, top: 24 * unit, width: 9 * unit, height: 48 * unit }]} />
    <View style={[...shade, { left: 21 * unit, top: 79 * unit, width: 58 * unit, height: 8 * unit }]} />
  </View>;

  if (shape === 'cube') return <View style={[StyleSheet.absoluteFill, { transform: [{ rotate: '-2deg' }] }]}>
    <View style={[styles.petal, solid, { left: 10 * unit, top: 10 * unit, width: 80 * unit, height: 80 * unit, borderRadius: 19 * unit }]} />
    <View style={[...highlight, { left: 22 * unit, top: 20 * unit, width: 26 * unit, height: 9 * unit, transform: [{ rotate: '-32deg' }] }]} />
    <View style={[...shade, { left: 70 * unit, top: 20 * unit, width: 12 * unit, height: 60 * unit }]} />
  </View>;

  return <View style={[StyleSheet.absoluteFill, { transform: [{ rotate: shape === 'pebble' ? '-9deg' : '0deg' }] }]}>
    <View style={[styles.petal, solid, shape === 'orb' ? {
      left: 6 * unit, top: 5 * unit, width: 88 * unit, height: 89 * unit,
      borderTopLeftRadius: 45 * unit, borderTopRightRadius: 43 * unit, borderBottomLeftRadius: 41 * unit, borderBottomRightRadius: 46 * unit,
    } : {
      left: 7 * unit, top: 7 * unit, width: 86 * unit, height: 86 * unit,
      borderTopLeftRadius: 38 * unit, borderTopRightRadius: 45 * unit, borderBottomLeftRadius: 34 * unit, borderBottomRightRadius: 40 * unit,
    }]} />
    <View style={[...highlight, { left: 24 * unit, top: 18 * unit, width: 27 * unit, height: 9 * unit, transform: [{ rotate: '-34deg' }] }]} />
    <View style={[...shade, { left: 25 * unit, top: 78 * unit, width: 50 * unit, height: 9 * unit, transform: [{ rotate: '4deg' }] }]} />
  </View>;
}

export function AgentAvatar({ id, shape, color, size = 56, working }: { id?: string; shape: AgentShape; color: string; size?: number; working?: boolean }) {
  const { reducedMotion } = useTheme();
  const { bootstrap } = useApp();
  const active = working ?? Boolean(id && bootstrap?.tasks.some(task => task.agentId === id && ['queued', 'running'].includes(task.status)));
  const lift = useSharedValue(0);
  const bodySize = size * 0.78;
  const unit = bodySize / 100;
  const faceColor = readableFace(color);
  const glintColor = faceColor === darkFace ? lightFace : darkFace;
  const eyeY = 42 + faceOffset[shape];
  const mouthY = 66 + faceOffset[shape];
  const showGlints = size >= 44;
  const showSmile = size >= 52;

  useEffect(() => {
    if (active && !reducedMotion) lift.value = withRepeat(withTiming(-size * 0.045, { duration: 700, easing: Easing.inOut(Easing.quad) }), -1, true);
    else { cancelAnimation(lift); lift.value = reducedMotion ? 0 : withTiming(0, { duration: 120 }); }
    return () => { cancelAnimation(lift); };
  }, [active, reducedMotion, size, lift]);

  const animatedStyle = useAnimatedStyle(() => ({ transform: [{ translateY: lift.value }] }));
  return <View style={[styles.frame, { width: size, height: size, backgroundColor: color + '16', borderRadius: size * 0.34 }]}>
    <Animated.View pointerEvents="none" style={[styles.body, { width: bodySize, height: bodySize }, animatedStyle]}>
      <CharacterBody shape={shape} color={color} unit={unit} />
      <View style={[styles.eye, { left: 32.5 * unit, top: eyeY * unit, width: 9 * unit, height: 16 * unit, borderRadius: 4.5 * unit, backgroundColor: faceColor }]} />
      <View style={[styles.eye, { left: 58.5 * unit, top: eyeY * unit, width: 9 * unit, height: 16 * unit, borderRadius: 4.5 * unit, backgroundColor: faceColor }]} />
      {showGlints ? <>
        <View style={[styles.glint, { left: 34 * unit, top: (eyeY + 2.5) * unit, width: 3 * unit, height: 3 * unit, borderRadius: 1.5 * unit, backgroundColor: glintColor }]} />
        <View style={[styles.glint, { left: 60 * unit, top: (eyeY + 2.5) * unit, width: 3 * unit, height: 3 * unit, borderRadius: 1.5 * unit, backgroundColor: glintColor }]} />
      </> : null}
      {showSmile ? <View style={[styles.mouth, { left: 43 * unit, top: (mouthY - 2) * unit, width: 14 * unit, height: 7 * unit, borderColor: faceColor, borderBottomWidth: Math.max(1, 2.1 * unit), borderBottomLeftRadius: 7 * unit, borderBottomRightRadius: 7 * unit }]} /> : null}
      {size >= 72 ? <>
        <View style={[styles.cheek, { left: 22.8 * unit, top: (mouthY - 6.2) * unit, width: 6.4 * unit, height: 6.4 * unit, borderRadius: 3.2 * unit, backgroundColor: faceColor }]} />
        <View style={[styles.cheek, { left: 70.8 * unit, top: (mouthY - 6.2) * unit, width: 6.4 * unit, height: 6.4 * unit, borderRadius: 3.2 * unit, backgroundColor: faceColor }]} />
      </> : null}
    </Animated.View>
  </View>;
}

const styles = StyleSheet.create({
  frame: { alignItems: 'center', justifyContent: 'center' },
  body: { alignItems: 'center', justifyContent: 'center' },
  petal: { position: 'absolute' },
  detail: { position: 'absolute' },
  highlight: { backgroundColor: '#FFFFFF', opacity: 0.22 },
  shade: { backgroundColor: darkFace, opacity: 0.08 },
  eye: { position: 'absolute' },
  glint: { position: 'absolute', opacity: 0.88 },
  mouth: { position: 'absolute', backgroundColor: 'transparent', opacity: 0.72 },
  cheek: { position: 'absolute', opacity: 0.12 },
});
