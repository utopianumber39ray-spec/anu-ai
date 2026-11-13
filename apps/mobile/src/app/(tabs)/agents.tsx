import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { HoverPressable as Pressable } from '../../components/hover-pressable';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../../state/app-state';
import { font, radius, space, type, useTheme } from '../../theme';
import { AgentAvatar } from '../../components/agent-avatar';
import { Button, EmptyState, ErrorState, IconButton, LoadingState, Page } from '../../components/ui';

export default function Agents() {
  const { colors } = useTheme();
  const { bootstrap, loading, error, refresh } = useApp();
  const { width } = useWindowDimensions();
  const compact = width < 480;
  const narrow = width < 360;
  if (loading && !bootstrap) return <Page title="وكلاؤك"><LoadingState /></Page>;
  if (!bootstrap) return <Page title="وكلاؤك"><ErrorState message={error ?? 'لا توجد بيانات بعد.'} retry={() => { void refresh(); }} /></Page>;
  const agents = [...bootstrap.agents].sort((a, b) => Number(b.pinned) - Number(a.pinned) || Number(b.isPrimary) - Number(a.isPrimary));
  return <Page title="وكلاؤك" subtitle="لكل وكيل شخصيته ومحادثته وطريقته في مساعدتك." action={<Button testID="new-agent" label="وكيل جديد" icon="add" onPress={() => router.push('/agent/new')} compact />}>
    {error ? <Text accessibilityRole="alert" style={[styles.error, { color: colors.danger }]}>{error}</Text> : null}
    {agents.length ? <View style={[styles.list, { borderTopColor: colors.border }]}>{agents.map(agent => <View key={agent.id} style={[styles.row, { borderBottomColor: colors.border }]}>
      <Pressable testID={`conversation-agent-${agent.id}`} accessibilityRole="button" accessibilityLabel={`محادثة ${agent.name}`} onPress={() => router.push({ pathname: '/', params: { agent: agent.id } })} style={({ hovered, pressed }) => [styles.agentButton, {
        backgroundColor: hovered ? colors.surface : 'transparent',
        opacity: pressed ? 0.65 : 1,
      }]}>
        <AgentAvatar {...agent} size={52} />
        <View style={styles.identity}>
          <View style={styles.nameRow}>
            <Text numberOfLines={1} style={[styles.name, { color: colors.ink }]}>{agent.name}</Text>
            {agent.isPrimary && !narrow ? <Text style={[styles.primary, { color: colors.muted, backgroundColor: colors.surface }]}>الرئيسي</Text> : null}
            {agent.pinned ? <Ionicons name="pin" size={15} color={colors.muted} accessibilityLabel="مثبت" /> : null}
          </View>
          <Text numberOfLines={1} style={[styles.role, { color: colors.muted }]}>{agent.role}</Text>
        </View>
        <View style={[styles.chatCue, compact && styles.chatCueCompact, { backgroundColor: colors.accentSoft }]}>
          <Ionicons name="chatbubble-ellipses-outline" size={19} color={colors.ink} />
          {compact ? null : <Text style={[styles.chatText, { color: colors.ink }]}>محادثة</Text>}
        </View>
      </Pressable>
      <IconButton testID={`agent-${agent.id}`} icon="create-outline" label={`تعديل ${agent.name}`} onPress={() => router.push(`/agent/${agent.id}`)} />
    </View>)}</View> : <EmptyState title="من تريد أن يكون وكيلك الأول؟" detail="امنحه اسمًا وشكلًا وأدوات، ثم ابدأ الحديث معه." action={<Button label="اصنع وكيلًا" icon="add" onPress={() => router.push('/agent/new')} />} />}
  </Page>;
}

const styles = StyleSheet.create({
  list: { borderTopWidth: 1 },
  row: { minHeight: 88, borderBottomWidth: 1, flexDirection: 'row', alignItems: 'center', gap: space.xs, paddingVertical: space.xs },
  agentButton: { flex: 1, minWidth: 0, minHeight: 72, flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.sm, borderRadius: radius.md },
  identity: { flex: 1, minWidth: 0, gap: space.xs },
  nameRow: { minHeight: 24, flexDirection: 'row', alignItems: 'center', gap: space.sm },
  name: { fontFamily: font, fontSize: type.body, fontWeight: '500', lineHeight: 24, textAlign: 'right', writingDirection: 'rtl', flexShrink: 1 },
  primary: { fontFamily: font, fontSize: type.small, lineHeight: 20, paddingHorizontal: space.sm, borderRadius: radius.sm, textAlign: 'right', writingDirection: 'rtl' },
  role: { fontFamily: font, fontSize: 14, lineHeight: 22, textAlign: 'right', writingDirection: 'rtl' },
  chatCue: { minWidth: 44, height: 44, paddingHorizontal: space.md, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.xs, borderRadius: radius.sm },
  chatCueCompact: { width: 44, paddingHorizontal: 0 },
  chatText: { fontFamily: font, fontSize: 14, lineHeight: 20, fontWeight: '500', textAlign: 'center', writingDirection: 'rtl' },
  error: { fontFamily: font, fontSize: 14, lineHeight: 22, textAlign: 'right', writingDirection: 'rtl' },
});
