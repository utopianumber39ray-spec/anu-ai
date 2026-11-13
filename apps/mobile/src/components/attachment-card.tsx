import { StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import type { Artifact } from '@anu/shared';
import { font, radius, space, type, useTheme } from '../theme';
import { HoverPressable as Pressable } from './hover-pressable';

export function AttachmentCard({ file, onOpen }: { file: Artifact; onOpen?: () => void }) {
  const { colors } = useTheme();
  const image = file.mimeType.startsWith('image/');
  return <Pressable testID={`open-artifact-${file.id}`} accessibilityRole="button" accessibilityLabel={`معاينة ${file.name}`} onPress={onOpen ?? (() => router.push({ pathname: '/file/[id]', params: { id: file.id } }))}
    style={({ hovered, pressed }) => [styles.card, { backgroundColor: hovered ? colors.accentSoft : colors.surface, opacity: pressed ? 0.7 : 1 }]}>
    <View style={[styles.icon, { backgroundColor: colors.elevated }]}><Ionicons name={image ? 'image-outline' : 'document-text-outline'} size={21} color={colors.ink} /></View>
    <View style={styles.text}>
      <Text numberOfLines={1} style={[styles.name, { color: colors.ink }]}>{file.name}</Text>
      <Text numberOfLines={1} style={[styles.size, { color: colors.muted }]}>{formatSize(file.size)}</Text>
    </View>
    <Ionicons name="arrow-back" size={18} color={colors.muted} />
  </Pressable>;
}

export function formatSize(size: number) {
  if (size < 1024) return `${size} بايت`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} كيلوبايت`;
  return `${(size / 1024 / 1024).toFixed(1)} ميغابايت`;
}

const styles = StyleSheet.create({
  card: { maxWidth: 380, minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: space.md, borderRadius: radius.md, padding: space.sm },
  icon: { width: 44, height: 44, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1, minWidth: 0, gap: space.xs },
  name: { fontFamily: font, fontSize: type.small, fontWeight: '500', lineHeight: 20, textAlign: 'left', writingDirection: 'ltr' },
  size: { fontFamily: font, fontSize: 12, lineHeight: 18, textAlign: 'left', writingDirection: 'ltr' },
});
