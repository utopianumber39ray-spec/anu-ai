import { StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../state/app-state';
import { font, radius, space, type, useTheme } from '../theme';
import { HoverPressable as Pressable } from './hover-pressable';

export function WorkspaceHeader({ onSearch, onCreate, searchActive = false }: {
  onSearch?: () => void; onCreate?: () => void; searchActive?: boolean;
}) {
  const { colors } = useTheme();
  const { bootstrap } = useApp();
  const initial = bootstrap?.user.name.trim().charAt(0) || 'أ';
  return <View style={styles.header}>
    <Pressable testID="account-settings" accessibilityRole="button" accessibilityLabel="الحساب والإعدادات" onPress={() => router.push('/profile')}
      style={({ hovered, pressed }) => [styles.account, { backgroundColor: hovered ? colors.accentSoft : colors.surface, opacity: pressed ? 0.65 : 1 }]}>
      <Text style={[styles.initial, { color: colors.ink }]}>{initial}</Text>
    </Pressable>
    <Pressable testID="all-agents" accessibilityRole="button" accessibilityLabel="كل الوكلاء" onPress={() => router.push('/agents')}
      style={({ pressed }) => [styles.brand, { opacity: pressed ? 0.55 : 1 }]}>
      <Text style={[styles.brandText, { color: colors.ink }]}>ANU</Text>
    </Pressable>
    <View style={styles.actions}>
      {onSearch ? <HeaderAction testID="agent-search-toggle" icon={searchActive ? 'close' : 'search-outline'} label={searchActive ? 'إغلاق البحث' : 'البحث في الوكلاء'} onPress={onSearch} /> : null}
      {onCreate ? <HeaderAction testID="new-agent" icon="add" label="وكيل جديد" onPress={onCreate} /> : null}
      {!onSearch && !onCreate ? <View style={styles.actionsPlaceholder} /> : null}
    </View>
  </View>;
}

function HeaderAction({ testID, icon, label, onPress }: { testID: string; icon: keyof typeof Ionicons.glyphMap; label: string; onPress: () => void }) {
  const { colors } = useTheme();
  return <Pressable testID={testID} accessibilityRole="button" accessibilityLabel={label} onPress={onPress}
    style={({ hovered, pressed }) => [styles.action, { backgroundColor: hovered ? colors.surface : 'transparent', opacity: pressed ? 0.6 : 1 }]}>
    <Ionicons name={icon} size={23} color={colors.ink} />
  </Pressable>;
}

const styles = StyleSheet.create({
  header: { width: '100%', maxWidth: 1080, height: 64, paddingHorizontal: space.md, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', alignSelf: 'center' },
  account: { width: 36, height: 36, margin: space.xs, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  initial: { fontFamily: font, fontSize: type.body, fontWeight: '500' },
  brand: { minWidth: 64, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderRadius: radius.sm },
  brandText: { fontFamily: font, fontSize: 17, lineHeight: 24, fontWeight: '600', letterSpacing: 2 },
  actions: { minWidth: 88, flexDirection: 'row', justifyContent: 'flex-end' },
  action: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: radius.sm },
  actionsPlaceholder: { width: 88, height: 44 },
});
