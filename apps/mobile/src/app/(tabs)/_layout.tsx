import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { router, Tabs, useLocalSearchParams } from 'expo-router';
import type { BottomTabBarProps } from 'expo-router/tabs';
import { HoverPressable as Pressable } from '../../components/hover-pressable';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../../state/app-state';
import { font, radius, space, type, useTheme } from '../../theme';
import { AgentAvatar } from '../../components/agent-avatar';

const icons: Record<string, keyof typeof Ionicons.glyphMap> = {
  index: 'chatbubble-ellipses-outline', tasks: 'checkmark-circle-outline', agents: 'grid-outline', profile: 'settings-outline',
};

const selectedIcons: Record<string, keyof typeof Ionicons.glyphMap> = {
  index: 'chatbubble-ellipses', tasks: 'checkmark-circle', agents: 'grid', profile: 'settings',
};

const labels: Record<string, string> = {
  index: 'المحادثة', tasks: 'المهام', agents: 'الوكلاء', profile: 'الإعدادات',
};

function Navigation({ state, navigateToTab }: BottomTabBarProps) {
  const { colors } = useTheme();
  const { bootstrap } = useApp();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const params = useLocalSearchParams<{ agent?: string | string[] }>();
  const wide = width >= 1024;
  const agents = [...(bootstrap?.agents ?? [])].sort((a, b) => Number(b.pinned) - Number(a.pinned) || Number(b.isPrimary) - Number(a.isPrimary));
  const primary = agents.find(agent => agent.isPrimary) ?? agents[0];
  const requestedAgent = typeof params.agent === 'string' ? params.agent : undefined;
  const selectedAgentId = agents.some(agent => agent.id === requestedAgent) ? requestedAgent : primary?.id;
  const chatFocused = state.routes[state.index]?.name === 'index';

  return <View style={[wide ? styles.sidebar : styles.bar, {
    backgroundColor: colors.background,
    borderColor: colors.border,
    paddingBottom: wide ? Math.max(insets.bottom, space.xl) : Math.max(insets.bottom, space.sm),
    paddingTop: wide ? Math.max(insets.top, space.xl) : space.sm,
  }]}>
    {wide ? <>
      <View style={styles.brand}>
        <View style={[styles.brandMark, { backgroundColor: colors.ink }]}>
          <View style={[styles.brandEye, { backgroundColor: colors.background }]} />
          <View style={[styles.brandEye, { backgroundColor: colors.background }]} />
        </View>
        <Text style={[styles.logo, { color: colors.ink }]}>ANU</Text>
      </View>
      <Pressable testID="new-agent" accessibilityRole="button" accessibilityLabel="وكيل جديد" onPress={() => router.push('/agent/new')} style={({ pressed, hovered }) => [styles.create, {
        backgroundColor: hovered ? colors.accent + 'E8' : colors.accent,
        opacity: pressed ? 0.7 : 1,
      }]}>
        <Ionicons name="add" size={20} color={colors.onAccent} />
        <Text style={[styles.createText, { color: colors.onAccent }]}>وكيل جديد</Text>
      </Pressable>
    </> : null}
    {state.routes.map((route, index) => {
      const focused = state.index === index;
      const label = labels[route.name] ?? route.name;
      return <Pressable key={route.key} testID={`tab-${route.name}`} accessibilityRole="tab" aria-selected={focused} accessibilityState={{ selected: focused }} accessibilityLabel={label}
        onPress={() => navigateToTab(route.key)}
        style={({ pressed, hovered }) => [wide ? styles.sideItem : styles.tab, {
          backgroundColor: focused && wide ? colors.accentSoft : hovered ? colors.surface : 'transparent',
          opacity: pressed ? 0.65 : 1,
        }]}>
        {wide ? <Ionicons name={focused ? selectedIcons[route.name] : icons[route.name]} size={20} color={focused ? colors.ink : colors.muted} />
          : <View style={[styles.tabIcon, { backgroundColor: focused ? colors.accentSoft : 'transparent' }]}>
            <Ionicons name={focused ? selectedIcons[route.name] : icons[route.name]} size={22} color={focused ? colors.ink : colors.muted} />
          </View>}
        <Text numberOfLines={1} style={[styles.tabText, wide && styles.sideItemText, {
          color: focused ? colors.ink : colors.muted,
          fontWeight: focused ? '500' : '400',
        }]}>{label}</Text>
      </Pressable>;
    })}
    {wide ? <View style={styles.sideBottom}>
      <Text style={[styles.navLabel, { color: colors.muted }]}>وكلاؤك</Text>
      {agents.slice(0, 3).map(agent => {
        const selected = chatFocused && agent.id === selectedAgentId;
        return <Pressable key={agent.id} accessibilityRole="button" accessibilityLabel={`محادثة ${agent.name}`} aria-selected={selected} accessibilityState={{ selected }} onPress={() => router.push({ pathname: '/', params: { agent: agent.id } })} style={({ pressed, hovered }) => [styles.agentLink, {
          backgroundColor: selected ? colors.accentSoft : hovered ? colors.surface : 'transparent',
          opacity: pressed ? 0.65 : 1,
        }]}>
          <AgentAvatar {...agent} size={32} />
          <Text numberOfLines={1} style={[styles.agentLinkText, { color: colors.ink, fontWeight: selected ? '500' : '400' }]}>{agent.name}</Text>
          {agent.isPrimary ? <Text style={[styles.agentPrimary, { color: colors.muted }]}>الرئيسي</Text> : null}
        </Pressable>;
      })}
      {bootstrap?.user ? <Pressable accessibilityRole="button" accessibilityLabel="فتح الإعدادات" onPress={() => router.push('/profile')} style={({ pressed, hovered }) => [styles.account, {
        borderTopColor: colors.border,
        backgroundColor: hovered ? colors.surface : 'transparent',
        opacity: pressed ? 0.65 : 1,
      }]}>
        <View style={[styles.userAvatar, { backgroundColor: colors.surface }]}>
          <Text style={[styles.userInitial, { color: colors.ink }]}>{bootstrap.user.name.trim().charAt(0)}</Text>
        </View>
        <View style={styles.accountText}>
          <Text numberOfLines={1} style={[styles.accountName, { color: colors.ink }]}>{bootstrap.user.name}</Text>
          <Text style={[styles.accountCaption, { color: colors.muted }]}>مساحتك الشخصية</Text>
        </View>
        <Ionicons name="chevron-back" size={16} color={colors.muted} />
      </Pressable> : null}
    </View> : null}
  </View>;
}

export default function TabsLayout() {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const wide = width >= 1024;
  return <Tabs screenOptions={{
    headerShown: false,
    sceneStyle: { backgroundColor: colors.background, marginLeft: 0, marginRight: wide ? 260 : 0 },
  }} tabBar={props => <Navigation {...props} />}>
    <Tabs.Screen name="index" options={{ title: 'المحادثة' }} />
    <Tabs.Screen name="tasks" options={{ title: 'المهام' }} />
    <Tabs.Screen name="agents" options={{ title: 'الوكلاء' }} />
    <Tabs.Screen name="profile" options={{ title: 'الإعدادات' }} />
  </Tabs>;
}

const styles = StyleSheet.create({
  bar: { borderTopWidth: 1, flexDirection: 'row', paddingHorizontal: space.sm, minHeight: 72, gap: space.xs },
  tab: { flex: 1, minHeight: 56, alignItems: 'center', justifyContent: 'center', gap: space.xs, borderRadius: radius.sm },
  tabIcon: { width: 40, height: 32, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center' },
  tabText: { fontFamily: font, fontSize: type.small, lineHeight: 20, textAlign: 'center', writingDirection: 'rtl' },
  sidebar: { position: 'absolute', right: 0, top: 0, bottom: 0, width: 260, borderLeftWidth: 1, paddingHorizontal: space.lg, gap: space.xs },
  brand: { height: 52, paddingHorizontal: space.sm, flexDirection: 'row', gap: space.md, alignItems: 'center', marginBottom: space.md },
  brandMark: { width: 30, height: 30, borderRadius: 15, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4 },
  brandEye: { width: 3, height: 7, borderRadius: 2, transform: [{ rotate: '12deg' }] },
  logo: { fontFamily: font, fontSize: 20, letterSpacing: 2, fontWeight: '600', textAlign: 'left' },
  create: { minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.sm, borderRadius: radius.md, marginBottom: space.lg },
  createText: { fontFamily: font, fontSize: 15, fontWeight: '500' },
  navLabel: { fontFamily: font, fontSize: type.small, lineHeight: 20, textAlign: 'right', writingDirection: 'rtl', paddingHorizontal: space.md, marginBottom: space.xs },
  sideItem: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.md, borderRadius: radius.sm },
  sideItemText: { fontSize: 15, lineHeight: 24, textAlign: 'right' },
  sideBottom: { marginTop: 'auto', paddingTop: space.xl, gap: space.xs },
  agentLink: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: space.sm, borderRadius: radius.sm },
  agentLinkText: { flex: 1, minWidth: 0, fontFamily: font, fontSize: 15, lineHeight: 22, textAlign: 'right', writingDirection: 'rtl' },
  agentPrimary: { fontFamily: font, fontSize: type.small, lineHeight: 20, textAlign: 'right', writingDirection: 'rtl' },
  account: { marginTop: space.md, borderTopWidth: 1, paddingTop: space.lg, paddingHorizontal: space.xs, minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: space.sm },
  userAvatar: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  userInitial: { fontFamily: font, fontSize: 16, fontWeight: '500' },
  accountText: { flex: 1, minWidth: 0, gap: 1 },
  accountName: { fontFamily: font, fontSize: 14, lineHeight: 22, fontWeight: '500', textAlign: 'right', writingDirection: 'rtl' },
  accountCaption: { fontFamily: font, fontSize: type.small, lineHeight: 20, textAlign: 'right', writingDirection: 'rtl' },
});
