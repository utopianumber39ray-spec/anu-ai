import { useEffect, useState } from 'react';
import { Alert, Platform, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import type { AgentShape, AgentTool, Memory } from '@anu/shared';
import { useApp } from '../../state/app-state';
import { api } from '../../lib/api';
import { font, radius, space, type, useTheme } from '../../theme';
import { AgentAvatar } from '../../components/agent-avatar';
import { BackButton, Button, ErrorState, LoadingState, Page } from '../../components/ui';
import { HoverPressable as Pressable } from '../../components/hover-pressable';

const colors = ['#55C98F', '#FF6B57', '#4EA8FF', '#FFC247', '#A77BF3', '#FF5D8F'];
const shapes: AgentShape[] = ['orb', 'pebble', 'arch', 'bloom', 'cube', 'spark'];
const tools: { id: AgentTool; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { id: 'notes', label: 'ملاحظات', icon: 'document-text-outline' },
  { id: 'planner', label: 'تخطيط', icon: 'list-outline' },
  { id: 'calculator', label: 'حساب', icon: 'calculator-outline' },
  { id: 'files', label: 'ملفات', icon: 'folder-open-outline' },
  { id: 'web', label: 'بحث الويب', icon: 'globe-outline' },
];

export default function AgentEditor() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { bootstrap, loading } = useApp();
  const existing = bootstrap?.agents.find(agent => agent.id === id);
  if (id !== 'new' && !existing) return <Page title="الوكيل">{loading && !bootstrap ? <LoadingState /> : <ErrorState message="الوكيل غير موجود أو تمت أرشفته." retry={() => router.replace('/agents')} />}</Page>;
  return <AgentForm key={existing?.id ?? 'new'} existing={existing} />;
}

function AgentForm({ existing }: { existing?: import('@anu/shared').Agent }) {
  const id = existing?.id ?? 'new';
  const isNew = !existing;
  const { width } = useWindowDimensions();
  const compact = width < 500;
  const { colors: theme } = useTheme();
  const { saveAgent, refresh } = useApp();
  const [name, setName] = useState(existing?.name ?? '');
  const [role, setRole] = useState(existing?.role ?? '');
  const [instructions, setInstructions] = useState(existing?.instructions ?? 'أنجز المطلوب بوضوح واحفظ النتيجة النهائية في ملف.');
  const [personality, setPersonality] = useState(existing?.personality ?? 'هادئ ودقيق');
  const [color, setColor] = useState(existing?.color ?? colors[0]);
  const [shape, setShape] = useState<AgentShape>(existing?.shape ?? 'orb');
  const [selectedTools, setSelectedTools] = useState<string[]>(existing?.tools ?? ['notes', 'planner', 'files']);
  const [detailsExpanded, setDetailsExpanded] = useState(false);
  const [memories, setMemories] = useState<Memory[]>([]);
  const [memory, setMemory] = useState('');
  const [memoryReload, setMemoryReload] = useState(0);
  const [saving, setSaving] = useState(false);
  const [memorySaving, setMemorySaving] = useState(false);
  const [memoriesLoading, setMemoriesLoading] = useState(!isNew);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [memoryError, setMemoryError] = useState('');
  const [memoryLoadError, setMemoryLoadError] = useState('');

  useEffect(() => {
    if (isNew) return;
    let mounted = true;
    api.memories(id)
      .then(result => { if (mounted) setMemories(result.memories); })
      .catch(reason => { if (mounted) setMemoryLoadError(reason instanceof Error ? reason.message : 'تعذر تحميل الذاكرة.'); })
      .finally(() => { if (mounted) setMemoriesLoading(false); });
    return () => { mounted = false; };
  }, [id, isNew, memoryReload]);

  async function save() {
    if (saving) return;
    if (!name.trim() || !role.trim()) { setError('اكتب اسم الوكيل ودوره أولًا.'); return; }
    setSaving(true); setError(''); setNotice('');
    try {
      const agent = await saveAgent(isNew ? null : id, { name: name.trim(), role: role.trim(), instructions, personality, color, shape, tools: selectedTools, pinned: existing?.pinned });
      if (isNew) router.replace({ pathname: '/', params: { agent: agent.id } });
      else setNotice('حُفظت تعديلات الوكيل.');
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'تعذر حفظ الوكيل.'); }
    finally { setSaving(false); }
  }

  async function addMemory() {
    if (!memory.trim() || isNew || memorySaving) return;
    setMemorySaving(true); setMemoryError('');
    try {
      const item = await api.addMemory(id, memory.trim());
      setMemories(current => [item, ...current]);
      setMemory('');
    } catch (reason) { setMemoryError(reason instanceof Error ? reason.message : 'تعذر حفظ الذاكرة.'); }
    finally { setMemorySaving(false); }
  }

  async function removeMemory(memoryId: string) {
    setMemoryError('');
    try { await api.deleteMemory(id, memoryId); setMemories(current => current.filter(item => item.id !== memoryId)); }
    catch (reason) { setMemoryError(reason instanceof Error ? reason.message : 'تعذر حذف الذاكرة.'); }
  }

  async function action(kind: 'pin' | 'duplicate' | 'archive' | 'primary') {
    if (!existing) return;
    setError(''); setNotice('');
    try {
      if (kind === 'pin') await api.updateAgent(id, { ...existing, pinned: !existing.pinned });
      if (kind === 'primary') await api.updateAgent(id, { ...existing, isPrimary: true });
      if (kind === 'duplicate') await api.duplicateAgent(id);
      if (kind === 'archive') await api.archiveAgent(id);
      await refresh();
      if (kind === 'archive' || kind === 'duplicate') router.replace('/agents');
      else setNotice(kind === 'pin' ? 'تغيّر تثبيت الوكيل.' : 'أصبح وكيلك الرئيسي.');
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'تعذر تنفيذ الإجراء.'); }
  }

  function archive() {
    if (Platform.OS === 'web' && !window.confirm('سيختفي الوكيل من مساحتك، وتبقى مهامه السابقة محفوظة.')) return;
    if (Platform.OS !== 'web') Alert.alert('أرشفة الوكيل', 'تبقى مهامه السابقة محفوظة.', [{ text: 'إلغاء', style: 'cancel' }, { text: 'أرشف', style: 'destructive', onPress: () => { void action('archive'); } }]);
    else void action('archive');
  }

  return <Page chrome={false} wide title={isNew ? 'وكيل جديد' : `تعديل ${existing?.name ?? 'الوكيل'}`} subtitle={isNew ? 'اسم وشكل، ثم نبدأ.' : 'شخصيته وأدواته وذاكرته، ببساطة.'} action={<View style={styles.headerActions}><BackButton /><Button testID="save-agent" label={isNew ? 'إنشاء' : 'حفظ'} icon="checkmark" onPress={() => { void save(); }} loading={saving} compact /></View>}>
    {error ? <Text accessibilityRole="alert" style={[styles.notice, { color: theme.danger }]}>{error}</Text> : null}
    {notice ? <Text accessibilityRole="status" style={[styles.notice, { color: theme.success }]}>{notice}</Text> : null}
    <View style={styles.layout}>
      <View style={styles.preview} accessibilityLabel="معاينة الوكيل">
        <Text style={[styles.previewLabel, { color: theme.muted }]}>هكذا سيظهر وكيلك</Text>
        <AgentAvatar shape={shape} color={color} size={104} working={false} />
        <View style={styles.previewText}>
          <Text numberOfLines={1} style={[styles.previewName, { color: theme.ink }]}>{name || 'وكيلك الجديد'}</Text>
          <Text numberOfLines={2} style={[styles.previewRole, { color: theme.muted }]}>{role || 'ما الذي سيساعدك فيه؟'}</Text>
        </View>
      </View>
      <View style={styles.form}>
        <View style={styles.identity}>
          <View style={styles.sectionIntro}><SectionHeading>عرّفه</SectionHeading><Text style={[styles.hint, { color: theme.muted }]}>اسم قصير ودور واضح يجعلان العمل معه أسهل.</Text></View>
          <View style={styles.fields}>
            <Field label="اسم الوكيل" value={name} onChange={setName} placeholder="مثال: سديم" testID="agent-name" />
            <Field label="دوره" value={role} onChange={setRole} placeholder="مثال: ينظم يومي ويكتب خططي" testID="agent-role" />
          </View>
        </View>
        <View style={[styles.section, { borderTopColor: theme.border }]}>
          <View style={styles.sectionIntro}><SectionHeading>شكله ولونه</SectionHeading><Text style={[styles.hint, { color: theme.muted }]}>اختر الشخصية الصغيرة التي ستميّزه في مساحتك.</Text></View>
          <View style={styles.pickerGroup}>
            <Text style={[styles.pickerLabel, { color: theme.ink }]}>الشكل</Text>
            <View style={styles.shapes} accessibilityLabel="أشكال الوكيل">{shapes.map(item => <Pressable key={item} testID={`shape-${item}`} accessibilityRole="radio" aria-checked={shape === item} accessibilityState={{ checked: shape === item }} accessibilityLabel={`شكل ${item}`} onPress={() => setShape(item)}
              style={[styles.shapeChoice, compact && styles.shapeChoiceCompact, { borderColor: shape === item ? theme.ink : 'transparent', backgroundColor: shape === item ? theme.surface : 'transparent' }]}><AgentAvatar shape={item} color={color} size={44} working={false} /></Pressable>)}</View>
          </View>
          <View style={styles.pickerGroup}>
            <View style={styles.colorHeading}><Text style={[styles.pickerLabel, { color: theme.ink }]}>اللون</Text><Text style={[styles.colorValue, { color: theme.muted }]}>{color}</Text></View>
            <View style={styles.colors} accessibilityLabel="ألوان الوكيل">{colors.map(item => <Pressable key={item} accessibilityRole="radio" aria-checked={color === item} accessibilityState={{ checked: color === item }} accessibilityLabel={`اللون ${item}`} onPress={() => setColor(item)}
              style={[styles.colorChoice, { borderColor: color === item ? theme.ink : 'transparent', backgroundColor: color === item ? theme.surface : 'transparent' }]}><View style={[styles.colorCircle, { backgroundColor: item }]}>{color === item ? <Ionicons name="checkmark" size={17} color="#242820" /> : null}</View></Pressable>)}</View>
          </View>
        </View>
        <View style={[styles.section, { borderTopColor: theme.border }]}>
          <View style={styles.sectionIntro}><SectionHeading>أدواته</SectionHeading><Text style={[styles.hint, { color: theme.muted }]}>اختر ما يحتاجه فعلًا. بحث الويب يحتاج إعدادًا صريحًا على الخادم.</Text></View>
          <View style={styles.tools}>{tools.map(tool => { const enabled = selectedTools.includes(tool.id); return <Pressable key={tool.id} testID={`tool-${tool.id}`} accessibilityRole="checkbox" aria-checked={enabled} accessibilityState={{ checked: enabled }} accessibilityLabel={tool.label} onPress={() => setSelectedTools(current => enabled ? current.filter(item => item !== tool.id) : [...current, tool.id])}
            style={({ hovered }) => [styles.tool, { borderColor: enabled ? theme.ink + '45' : theme.border, backgroundColor: enabled ? theme.surface : hovered ? theme.surface : 'transparent' }]}>
            <Ionicons name={tool.icon} size={19} color={enabled ? theme.ink : theme.muted} /><Text numberOfLines={1} style={[styles.toolLabel, { color: enabled ? theme.ink : theme.muted }]}>{tool.label}</Text><Ionicons name={enabled ? 'checkmark-circle' : 'add-circle-outline'} size={18} color={enabled ? theme.ink : theme.muted} /></Pressable>; })}</View>
        </View>
        <View style={[styles.section, { borderTopColor: theme.border }]}>
          <Pressable accessibilityRole="button" accessibilityLabel="تفاصيل الشخصية وتعليمات العمل" aria-expanded={detailsExpanded} accessibilityState={{ expanded: detailsExpanded }} onPress={() => setDetailsExpanded(current => !current)} style={({ hovered }) => [styles.detailsToggle, { backgroundColor: hovered ? theme.surface : 'transparent' }]}>
            <View style={styles.detailsText}><Text style={[styles.detailsTitle, { color: theme.ink }]}>طبعه وطريقة عمله</Text><Text style={[styles.hint, { color: theme.muted }]}>{detailsExpanded ? 'عدّل الشخصية والتعليمات كما تريد.' : `${personality || 'شخصية مخصصة'} · تفاصيل اختيارية`}</Text></View>
            <Ionicons name={detailsExpanded ? 'chevron-up' : 'chevron-down'} size={20} color={theme.muted} />
          </Pressable>
          {detailsExpanded ? <View style={styles.fields}>
            <Field label="شخصيته" value={personality} onChange={setPersonality} placeholder="هادئ، مباشر، دقيق" />
            <Field label="تعليمات العمل" value={instructions} onChange={setInstructions} placeholder="كيف تريد أن يتعامل مع المهام؟" multiline />
          </View> : null}
        </View>
      </View>
    </View>
    {!isNew ? <>
      <View style={[styles.section, { borderTopColor: theme.border }]}><SectionHeading>{`ذاكرة ${existing?.name ?? 'الوكيل'}`}</SectionHeading>
        <Text style={[styles.hint, { color: theme.muted }]}>أضف تفضيلًا ثابتًا ليستخدمه في المهام القادمة. لا يُحفظ شيء تلقائيًا.</Text>
        <View style={styles.memoryInput}><TextInput testID="memory-input" accessibilityLabel="ذاكرة جديدة" value={memory} onChangeText={setMemory} placeholder="مثال: أفضل ملخصات لا تتجاوز صفحة" placeholderTextColor={theme.muted}
          style={[styles.input, styles.memoryField, { color: theme.ink, borderColor: theme.border, backgroundColor: theme.surface }]} /><Button compact label="أضف" onPress={() => { void addMemory(); }} disabled={!memory.trim()} loading={memorySaving} /></View>
        {memoryLoadError ? <View style={styles.inlineState}><Text accessibilityRole="alert" style={[styles.notice, { color: theme.danger }]}>{memoryLoadError}</Text><Button compact variant="secondary" label="أعد المحاولة" icon="refresh" onPress={() => { setMemoriesLoading(true); setMemoryLoadError(''); setMemoryReload(current => current + 1); }} /></View> : null}
        {memoryError ? <Text accessibilityRole="alert" style={[styles.notice, { color: theme.danger }]}>{memoryError}</Text> : null}
        {memoriesLoading && !memories.length ? <View accessibilityLabel="جارٍ تحميل الذاكرة" style={styles.memorySkeleton}>{[0, 1].map(item => <View key={item} style={[styles.memorySkeletonRow, { backgroundColor: theme.surface }]} />)}</View> : null}
        {!memoriesLoading && !memoryLoadError && !memories.length ? <Text style={[styles.hint, { color: theme.muted }]}>لا توجد ذكريات محفوظة بعد.</Text> : null}
        {memories.map(item => <View key={item.id} style={[styles.memory, { borderTopColor: theme.border }]}><Text style={[styles.memoryText, { color: theme.ink }]}>{item.content}</Text>
          <Pressable accessibilityRole="button" accessibilityLabel={`حذف الذاكرة ${item.content}`} onPress={() => { void removeMemory(item.id); }} style={styles.delete}><Ionicons name="trash-outline" size={18} color={theme.danger} /></Pressable></View>)}
      </View>
      <View style={[styles.section, { borderTopColor: theme.border }]}><SectionHeading>{`تنظيم ${existing?.name ?? 'الوكيل'}`}</SectionHeading>
        {existing?.isPrimary ? <View style={styles.primaryStatus}><Ionicons name="star" size={17} color={theme.ink} /><Text style={[styles.primaryStatusText, { color: theme.muted }]}>هذا وكيلك الرئيسي</Text></View> : null}
        <View style={styles.actions}>
          <Button compact variant="secondary" label={existing?.pinned ? 'إلغاء التثبيت' : 'تثبيت'} icon="pin-outline" onPress={() => { void action('pin'); }} />
          <Button compact variant="secondary" label="نسخ الوكيل" icon="copy-outline" onPress={() => { void action('duplicate'); }} />
          {!existing?.isPrimary ? <Button compact variant="secondary" label="اجعله رئيسيًا" icon="star-outline" onPress={() => { void action('primary'); }} /> : null}
          <Button compact variant="danger" label="أرشفة" icon="archive-outline" onPress={archive} />
        </View>
      </View>
    </> : null}
  </Page>;
}

function SectionHeading({ children }: { children: string }) {
  const { colors } = useTheme();
  return <Text accessibilityRole="header" aria-level={2} style={[styles.sectionHeading, { color: colors.ink }]}>{children}</Text>;
}

function Field({ label, value, onChange, placeholder, multiline = false, testID }: { label: string; value: string; onChange: (value: string) => void; placeholder: string; multiline?: boolean; testID?: string }) {
  const { colors } = useTheme();
  return <View style={styles.field}><Text style={[styles.fieldLabel, { color: colors.ink }]}>{label}</Text>
    <TextInput testID={testID} accessibilityLabel={label} value={value} onChangeText={onChange} placeholder={placeholder} placeholderTextColor={colors.muted} multiline={multiline}
      style={[styles.input, multiline && styles.multiline, { color: colors.ink, borderColor: colors.border, backgroundColor: colors.surface }]} /></View>;
}

const styles = StyleSheet.create({
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  layout: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xxl, alignItems: 'flex-start' },
  preview: { flex: 1, minWidth: 240, maxWidth: 360, alignItems: 'center', gap: space.lg, paddingVertical: space.lg },
  previewLabel: { fontFamily: font, fontSize: type.small, lineHeight: 20, textAlign: 'center', writingDirection: 'rtl' },
  previewText: { alignItems: 'center', gap: space.xs, minHeight: 66, width: '100%' },
  previewName: { fontFamily: font, fontSize: type.lead, fontWeight: '500', textAlign: 'center', maxWidth: '100%' },
  previewRole: { fontFamily: font, fontSize: type.body, lineHeight: 25, textAlign: 'center' },
  form: { flex: 1.35, minWidth: 240, gap: space.xl },
  identity: { gap: space.lg },
  sectionIntro: { gap: space.xs },
  sectionHeading: { fontFamily: font, fontSize: type.lead, lineHeight: 28, fontWeight: '500', textAlign: 'right', writingDirection: 'rtl' },
  fields: { gap: space.lg },
  section: { borderTopWidth: 1, paddingTop: space.xl, gap: space.lg },
  pickerGroup: { gap: space.md },
  pickerLabel: { fontFamily: font, fontSize: 14, fontWeight: '500', textAlign: 'right', writingDirection: 'rtl' },
  shapes: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: space.sm },
  shapeChoice: { width: 52, height: 52, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderRadius: radius.md },
  shapeChoiceCompact: { width: '30%', maxWidth: 64 },
  colorHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.md },
  colorValue: { fontFamily: font, fontSize: type.small, lineHeight: 20, textAlign: 'left', writingDirection: 'ltr' },
  colors: { flexDirection: 'row', justifyContent: 'space-between', width: '100%', maxWidth: 320, alignSelf: 'center' },
  colorChoice: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderRadius: radius.lg },
  colorCircle: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  field: { gap: space.sm },
  fieldLabel: { fontFamily: font, fontSize: 14, fontWeight: '500', textAlign: 'right', writingDirection: 'rtl' },
  input: { minHeight: 50, minWidth: 0, width: '100%', borderWidth: 1, borderRadius: radius.md, paddingHorizontal: space.lg, paddingVertical: space.md, fontFamily: font, fontSize: type.body, lineHeight: 25, textAlign: 'right', writingDirection: 'rtl' },
  multiline: { minHeight: 124, textAlignVertical: 'top' },
  tools: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  tool: { width: '48%', minWidth: 0, flexDirection: 'row', gap: space.xs, alignItems: 'center', minHeight: 52, paddingHorizontal: space.sm, borderWidth: 1, borderRadius: radius.md },
  toolLabel: { flex: 1, minWidth: 0, fontFamily: font, fontSize: 14, fontWeight: '500', textAlign: 'right' },
  detailsToggle: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: space.lg, borderRadius: radius.md, paddingHorizontal: space.sm },
  detailsText: { flex: 1, gap: space.xs },
  detailsTitle: { fontFamily: font, fontSize: type.body, lineHeight: 25, fontWeight: '500', textAlign: 'right', writingDirection: 'rtl' },
  hint: { fontFamily: font, fontSize: 14, lineHeight: 23, textAlign: 'right', writingDirection: 'rtl' },
  notice: { fontFamily: font, fontSize: type.body, textAlign: 'right', lineHeight: 24, writingDirection: 'rtl' },
  memoryInput: { flexDirection: 'row', gap: space.sm, alignItems: 'center' },
  memoryField: { flex: 1 },
  memorySkeleton: { gap: space.sm },
  memorySkeletonRow: { height: 44, borderRadius: radius.sm },
  inlineState: { alignItems: 'flex-end', gap: space.md },
  memory: { borderTopWidth: 1, paddingTop: space.sm, flexDirection: 'row', gap: space.md, alignItems: 'center' },
  memoryText: { flex: 1, minWidth: 0, fontFamily: font, fontSize: type.body, lineHeight: 25, textAlign: 'right', writingDirection: 'rtl' },
  delete: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  primaryStatus: { minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: space.sm },
  primaryStatusText: { fontFamily: font, fontSize: 14, lineHeight: 23, textAlign: 'right', writingDirection: 'rtl' },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
});
