import { useMemo, useState } from 'react';
import { StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../../state/app-state';
import { font, radius, space, type, useTheme } from '../../theme';
import { AgentAvatar } from '../../components/agent-avatar';
import { Button, EmptyState, ErrorState, IconButton, LoadingState, Page } from '../../components/ui';
import { WorkspaceHeader } from '../../components/workspace-header';
import { HoverPressable as Pressable } from '../../components/hover-pressable';

export default function Agents() {
  const { colors } = useTheme();
  const { bootstrap, loading, error, refresh } = useApp();
  const { width } = useWindowDimensions();
  const [searching, setSearching] = useState(false);
  const [query, setQuery] = useState('');
  const agents = useMemo(() => [...(bootstrap?.agents ?? [])]
    .sort((a, b) => Number(b.pinned) - Number(a.pinned) || Number(b.isPrimary) - Number(a.isPrimary))
    .filter(agent => !query.trim() || normalize(`${agent.name} ${agent.role} ${agent.personality}`).includes(normalize(query))), [bootstrap?.agents, query]);
  const narrow = width < 360;
  const header = <WorkspaceHeader searchActive={searching} onSearch={() => {
    setSearching(current => !current);
    if (searching) setQuery('');
  }} onCreate={() => router.push('/agent/new')} />;

  if (loading && !bootstrap) return <Page title="وكلاؤك" header={header}><LoadingState /></Page>;
  if (!bootstrap) return <Page title="وكلاؤك" header={header}><ErrorState message={error ?? 'لا توجد بيانات بعد.'} retry={() => { void refresh(); }} /></Page>;
  return <Page title="وكلاؤك" header={header}>
    {searching ? <View style={[styles.search, { backgroundColor: colors.surface }]}>
      <Ionicons name="search-outline" size={20} color={colors.muted} />
      <TextInput testID="agent-search" accessibilityLabel="البحث في الوكلاء" autoFocus value={query} onChangeText={setQuery} placeholder="ابحث باسم الوكيل أو دوره…" placeholderTextColor={colors.muted} style={[styles.searchInput, { color: colors.ink }]} returnKeyType="search" />
      {query ? <IconButton icon="close" label="مسح البحث" onPress={() => setQuery('')} /> : null}
    </View> : null}
    {error ? <Text accessibilityRole="alert" style={[styles.error, { color: colors.danger }]}>{error}</Text> : null}
    {agents.length ? <View style={styles.list}>{agents.map(agent => {
      const latest = bootstrap.tasks.find(task => task.agentId === agent.id);
      const active = latest && ['queued', 'running'].includes(latest.status);
      return <View key={agent.id} style={styles.row}>
        <Pressable testID={`conversation-agent-${agent.id}`} accessibilityRole="button" accessibilityLabel={`محادثة ${agent.name}`} onPress={() => router.push({ pathname: '/', params: { agent: agent.id } })}
          style={({ hovered, pressed }) => [styles.agentButton, { backgroundColor: hovered ? colors.surface : 'transparent', opacity: pressed ? 0.65 : 1 }]}>
          <AgentAvatar {...agent} size={58} />
          <View style={styles.identity}>
            <View style={styles.nameRow}>
              <Text numberOfLines={1} style={[styles.name, { color: colors.ink }]}>{agent.name}</Text>
              {agent.isPrimary && !narrow ? <Text style={[styles.primary, { color: colors.muted }]}>الرئيسي</Text> : null}
              {agent.pinned ? <Ionicons name="pin" size={14} color={colors.muted} accessibilityLabel="مثبت" /> : null}
            </View>
            <Text numberOfLines={1} style={[styles.role, { color: colors.muted }]}>{agent.role}</Text>
            {active ? <View style={styles.activeRow}><View style={[styles.activeDot, { backgroundColor: colors.success }]} /><Text style={[styles.activeText, { color: colors.success }]}>ينفذ مهمة الآن</Text></View> : null}
          </View>
        </Pressable>
        <IconButton testID={`agent-${agent.id}`} icon="ellipsis-horizontal" label={`تعديل ${agent.name}`} onPress={() => router.push(`/agent/${agent.id}`)} />
      </View>;
    })}</View> : <EmptyState title={query ? 'لا يوجد وكيل بهذا الاسم' : 'من تريد أن يكون وكيلك الأول؟'} detail={query ? 'جرّب اسمًا آخر أو امسح البحث لرؤية كل الوكلاء.' : 'امنحه اسمًا وشكلًا وأدوات، ثم ابدأ الحديث معه.'} action={<Button label={query ? 'مسح البحث' : 'اصنع وكيلًا'} icon={query ? 'close' : 'add'} onPress={() => query ? setQuery('') : router.push('/agent/new')} />} />}
  </Page>;
}

function normalize(value: string) {
  return value.toLocaleLowerCase('ar').normalize('NFKD').replace(/[\u064B-\u065F\u0670\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').trim();
}

const styles = StyleSheet.create({
  search: { minHeight: 52, borderRadius: 26, paddingRight: space.lg, paddingLeft: space.xs, flexDirection: 'row', alignItems: 'center', gap: space.sm },
  searchInput: { flex: 1, minWidth: 0, minHeight: 48, fontFamily: font, fontSize: type.body, textAlign: 'right', writingDirection: 'rtl' },
  list: { gap: space.xs },
  row: { minHeight: 80, flexDirection: 'row', alignItems: 'center' },
  agentButton: { flex: 1, minWidth: 0, minHeight: 80, flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.sm, paddingHorizontal: space.xs, borderRadius: radius.md },
  identity: { flex: 1, minWidth: 0, gap: space.xs },
  nameRow: { minHeight: 25, flexDirection: 'row', alignItems: 'center', gap: space.sm },
  name: { fontFamily: font, fontSize: 17, fontWeight: '500', lineHeight: 25, textAlign: 'right', writingDirection: 'rtl', flexShrink: 1 },
  primary: { fontFamily: font, fontSize: type.small, lineHeight: 20, textAlign: 'right', writingDirection: 'rtl' },
  role: { fontFamily: font, fontSize: 14, lineHeight: 21, textAlign: 'right', writingDirection: 'rtl' },
  activeRow: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  activeDot: { width: 5, height: 5, borderRadius: 3 },
  activeText: { fontFamily: font, fontSize: type.small, lineHeight: 18 },
  error: { fontFamily: font, fontSize: 14, lineHeight: 22, textAlign: 'right', writingDirection: 'rtl' },
});
