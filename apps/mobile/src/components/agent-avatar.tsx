import { StyleSheet, View } from 'react-native';
import type { AgentShape } from '@anu/shared';
import { useTheme } from '../theme';

export function AgentAvatar({ shape, color, size = 56 }: { shape: AgentShape; color: string; size?: number }) {
  const { colors } = useTheme();
  const shapeStyle = {
    orb: { borderRadius: size / 2 },
    pebble: { borderRadius: size * 0.42, transform: [{ rotate: '-10deg' }] },
    arch: { borderTopLeftRadius: size / 2, borderTopRightRadius: size / 2, borderBottomLeftRadius: size * 0.15, borderBottomRightRadius: size * 0.15 },
    bloom: { borderRadius: size * 0.32, transform: [{ rotate: '45deg' }] },
    cube: { borderRadius: size * 0.12 },
    spark: { borderRadius: size * 0.48, transform: [{ rotate: '20deg' }] },
  }[shape];
  const eye = Math.max(4, size * 0.095);
  return <View style={[styles.frame, { width: size, height: size, backgroundColor: color + '1C', borderRadius: size * 0.32 }]}>
    <View style={[styles.body, { width: size * 0.69, height: size * 0.69, backgroundColor: color }, shapeStyle]}>
      <View style={[styles.face, shape === 'bloom' && { transform: [{ rotate: '-45deg' }] }, shape === 'spark' && { transform: [{ rotate: '-20deg' }] }]}>
        <View style={{ width: eye, height: eye * 1.25, borderRadius: eye, backgroundColor: colors.elevated }} />
        <View style={{ width: eye, height: eye * 1.25, borderRadius: eye, backgroundColor: colors.elevated }} />
      </View>
    </View>
  </View>;
}

const styles = StyleSheet.create({
  frame: { alignItems: 'center', justifyContent: 'center' },
  body: { alignItems: 'center', justifyContent: 'center' },
  face: { flexDirection: 'row', gap: 7 },
});
