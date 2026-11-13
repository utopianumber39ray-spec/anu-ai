import { useMemo, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../../state/app-state';
import { font, radius, space, type, useTheme } from '../../theme';
import { Button, EmptyState, ErrorState, LoadingState, Page } from '../../components/ui';
import { TaskCard } from '../../components/task-card';
import { HoverPressable as Pressable } from '../../components/hover-pressable';

const filters = [
  { id: 'all', label: 'الكل' }, { id: 'active', label: 'قيد التنفيذ' }, { id: 'completed', label: 'مكتملة' }, { id: 'stopped', label: 'أخرى' },
] as const;

export default function Tasks() {
  const { colors } = useTheme();
  const { bootstrap, loading, error, refresh } = useApp();
  const [filter, setFilter] = useState<(typeof filters)[number]['id']>('all');
  const [query, setQuery] = useState('');
  const agents = useMemo(() => new Map(bootstrap?.agents.map(agent => [agent.id, agent])), [bootstrap?.agents]);
  const tasks = useMemo(() => {
    const normalized = normalizeSearch(query);
    return (bootstrap?.tasks ?? []).filter(task => {
      const agent = agents.get(task.agentId);
      const matchesFilter = filter === 'all' || filter === 'active' && ['queued', 'running'].includes(task.status)
        || filter === 'completed' && task.status === 'completed' || filter === 'stopped' && ['failed', 'cancelled'].includes(task.status);
      const matchesQuery = !normalized || normalizeSearch(`${task.title} ${task.goal} ${agent?.name ?? ''} ${agent?.role ?? ''}`).includes(normalized);
      return matchesFilter && matchesQuery;
    });
  }, [agents, bootstrap?.tasks, filter, query]);
  if (loading && !bootstrap) return <Page title="مهامك"><LoadingState /></Page>;
  if (!bootstrap) return <Page title="مهامك"><ErrorState message={error ?? 'لا توجد بيانات بعد.'} retry={() => { void refresh(); }} /></Page>;
  const hasRefinement = Boolean(query.trim()) || filter !== 'all';
  const clearRefinements = () => { setQuery(''); setFilter('all'); };
  return <Page wide title="مهامك" subtitle={`${bootstrap.tasks.length} مهمة محفوظة في مساحتك`}>
    <View style={styles.searchGroup}>
      <Text nativeID="task-search-label" style={[styles.searchLabel, { color: colors.muted }]}>بحث في المهام</Text>
      <View style={[styles.search, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Ionicons name="search-outline" size={20} color={colors.muted} />
        <TextInput testID="task-search" accessibilityLabel="بحث في المهام" accessibilityLabelledBy="task-search-label" value={query} onChangeText={setQuery}
          placeholder="ابحث عن مهمة أو وكيل…" placeholderTextColor={colors.muted} style={[styles.searchInput, { color: colors.ink }]}
          returnKeyType="search" autoCorrect={false} />
        {query ? <Pressable accessibilityRole="button" accessibilityLabel="مسح البحث" onPress={() => setQuery('')} style={({ pressed }) => [styles.clear, { opacity: pressed ? 0.55 : 1 }]}>
          <Ionicons name="close" size={19} color={colors.muted} />
        </Pressable> : null}
      </View>
    </View>
    <View accessibilityRole="tablist" accessibilityLabel="تصفية المهام" style={styles.filters}>{filters.map(item => <Pressable key={item.id} testID={`filter-${item.id}`}
      accessibilityRole="tab" aria-selected={filter === item.id} accessibilityState={{ selected: filter === item.id }} accessibilityLabel={item.label}
      onPress={() => setFilter(item.id)} style={({ hovered, pressed }) => [styles.filter, {
        backgroundColor: filter === item.id ? colors.accent : hovered ? colors.accentSoft : 'transparent',
        borderColor: filter === item.id ? colors.accent : colors.border,
        opacity: pressed ? 0.65 : 1,
      }]}>
      <Text style={[styles.filterText, { color: filter === item.id ? colors.onAccent : colors.ink }]}>{item.label}</Text>
    </Pressable>)}</View>
    {error ? <View accessibilityRole="alert" style={[styles.error, { borderColor: colors.danger + '35', backgroundColor: colors.danger + '08' }]}>
      <Ionicons name="cloud-offline-outline" size={21} color={colors.danger} />
      <Text style={[styles.errorText, { color: colors.danger }]}>{error}</Text>
      <Button compact variant="secondary" label="أعد المحاولة" onPress={() => { void refresh(); }} />
    </View> : null}
    {tasks.length ? <>
      <View style={styles.listMeta}>
        <Text accessibilityRole="header" style={[styles.listTitle, { color: colors.ink }]}>{hasRefinement ? 'نتائج البحث' : 'العمل الأخير'}</Text>
        <Text accessibilityLiveRegion="polite" style={[styles.listCount, { color: colors.muted }]}>{hasRefinement ? `${tasks.length} من ${bootstrap.tasks.length} مهمة` : 'الأحدث أولًا'}</Text>
      </View>
      <View nativeID="task-results" style={[styles.list, { borderTopColor: colors.border }]}>{tasks.map(task => <TaskCard key={task.id} task={task} />)}</View>
    </> : <EmptyState title={hasRefinement ? 'لا توجد نتائج مطابقة' : 'كل عملك يبدأ برسالة'}
      detail={hasRefinement ? 'لا يوجد عمل يطابق بحثك وتصفيتك. امسحهما للعودة إلى كل المهام.' : 'أرسل أول مهمة إلى وكيلك، وستجد تقدمها ونتيجتها هنا.'}
      action={hasRefinement ? <Button variant="secondary" label={query.trim() ? 'مسح البحث' : 'عرض كل المهام'} onPress={clearRefinements} />
        : <Button label="ابدأ محادثة" icon="chatbubble-outline" onPress={() => router.push('/')} />} />}
  </Page>;
}

function normalizeSearch(value: string) {
  return value.toLocaleLowerCase('ar').normalize('NFKD').replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/ة/g, 'ه').replace(/\s+/g, ' ').trim();
}

const styles = StyleSheet.create({
  searchGroup: { gap: space.sm },
  searchLabel: { fontFamily: font, fontSize: type.small, lineHeight: 20, textAlign: 'right', writingDirection: 'rtl' },
  search: { minHeight: 48, borderWidth: 1, borderRadius: radius.md, flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: space.lg },
  searchInput: { flex: 1, minWidth: 0, minHeight: 48, fontFamily: font, fontSize: type.body, textAlign: 'right', writingDirection: 'rtl' },
  clear: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  filter: { minHeight: 44, paddingHorizontal: space.lg, borderRadius: radius.md, borderWidth: 1, justifyContent: 'center' },
  filterText: { fontFamily: font, fontSize: 14, fontWeight: '500' },
  listMeta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: space.sm },
  listTitle: { fontFamily: font, fontSize: type.lead, fontWeight: '500', textAlign: 'right', writingDirection: 'rtl' },
  listCount: { fontFamily: font, fontSize: type.small, lineHeight: 20, textAlign: 'right', writingDirection: 'rtl' },
  list: { borderTopWidth: 1 },
  error: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.md, padding: space.md, borderWidth: 1, borderRadius: radius.md },
  errorText: { flex: 1, flexBasis: 180, minWidth: 0, fontFamily: font, fontSize: type.small, lineHeight: 21, textAlign: 'right', writingDirection: 'rtl' },
});
