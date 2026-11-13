import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform, Share, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import type { Artifact, TaskDetail } from '@anu/shared';
import { useApp } from '../../state/app-state';
import { api } from '../../lib/api';
import { font, radius, space, statusColor, statusLabel, type, useTheme } from '../../theme';
import { AgentAvatar } from '../../components/agent-avatar';
import { BackButton, Button, ErrorState, IconButton, Page, SectionTitle } from '../../components/ui';
import { relativeDate } from '../../components/task-card';
import { HoverPressable as Pressable } from '../../components/hover-pressable';
import { MarkdownText } from '../../components/markdown-text';

export default function TaskScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useTheme();
  const { bootstrap, refresh } = useApp();
  const [task, setTask] = useState<TaskDetail | null>(null);
  const [error, setError] = useState('');
  const [stopping, setStopping] = useState(false);
  const [showSteps, setShowSteps] = useState(false);
  const [downloadingId, setDownloadingId] = useState('');
  const [downloadError, setDownloadError] = useState('');
  const alive = useRef(true);
  const load = useCallback(async (refreshList = false) => {
    try {
      const next = await api.task(id);
      if (alive.current) { setTask(next); setError(''); }
      if (refreshList) await refresh();
      return next;
    } catch (reason) { if (alive.current) setError(reason instanceof Error ? reason.message : 'تعذر تحميل المهمة.'); return null; }
  }, [id, refresh]);

  useEffect(() => {
    alive.current = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    async function poll() {
      const next = await load();
      if (alive.current && next && ['queued', 'running'].includes(next.status)) timer = setTimeout(poll, 550);
      else if (next && alive.current) await refresh();
    }
    void poll();
    return () => { alive.current = false; if (timer) clearTimeout(timer); };
  }, [load, refresh]);

  async function stop() {
    if (stopping) return;
    setStopping(true); setError('');
    try { await api.cancelTask(id); await load(true); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'تعذر إيقاف المهمة.'); }
    finally { if (alive.current) setStopping(false); }
  }

  async function saveArtifact(artifact: Artifact) {
    if (downloadingId) return;
    setDownloadingId(artifact.id); setDownloadError('');
    try { await downloadArtifact(artifact); }
    catch (reason) { if (alive.current) setDownloadError(reason instanceof Error ? reason.message : 'تعذر تنزيل الملف. أعد المحاولة.'); }
    finally { if (alive.current) setDownloadingId(''); }
  }

  if (!task && !error) return <Page title="المهمة"><TaskLoadingState /></Page>;
  if (!task) return <Page title="المهمة"><ErrorState message={error} retry={() => { void load(); }} /></Page>;
  const agent = bootstrap?.agents.find(item => item.id === task.agentId);
  const color = statusColor(task.status, colors);
  const active = ['queued', 'running'].includes(task.status);
  const partial = Boolean(task.result) && task.status !== 'completed';
  const latestEvent = task.events[task.events.length - 1];
  return <Page chrome={false} title={task.title} subtitle={`${agent?.name ?? 'وكيل مؤرشف'} · ${relativeDate(task.createdAt)}`} action={<View style={styles.headerActions}><BackButton />{agent ? <IconButton icon="create-outline" label={`تعديل ${agent.name}`} onPress={() => router.push(`/agent/${agent.id}`)} /> : null}</View>}>
    <View style={styles.identity}>
      {agent ? <AgentAvatar {...agent} size={48} working={active} /> : <View style={styles.archive}><Ionicons name="archive-outline" size={26} color={colors.muted} /></View>}
      <View style={styles.identityText}>
        <Text numberOfLines={1} style={[styles.agentName, { color: colors.ink }]}>{agent?.name ?? 'وكيل مؤرشف'}</Text>
        <View style={styles.statusRow}><View style={[styles.statusDot, { backgroundColor: color }]} /><Text style={[styles.status, { color }]}>{statusLabel[task.status]}</Text></View>
      </View>
      {active ? <Text style={[styles.percent, { color }]}>{task.progress}٪</Text> : null}
    </View>
    {active ? <View style={[styles.activeWork, { backgroundColor: colors.surface }]}>
      <Text style={[styles.sectionLabel, { color: colors.muted }]}>الخطوة الحالية</Text>
      <Text style={[styles.step, { color: colors.ink }]}>{task.currentStep}</Text>
      <View accessibilityRole="progressbar" accessibilityLabel={`تقدم المهمة ${task.progress}٪`} accessibilityValue={{ min: 0, max: 100, now: task.progress }}
        style={[styles.track, { backgroundColor: colors.border }]}><View style={[styles.progress, { backgroundColor: color, width: `${Math.min(100, Math.max(0, task.progress))}%` }]} /></View>
      <View style={styles.activeFooter}><Text style={[styles.progressHint, { color: colors.muted }]}>يتحدث التقدم تلقائيًا</Text><Button testID="stop-task" compact variant="danger" label="إيقاف المهمة" icon="stop-outline" onPress={() => { void stop(); }} loading={stopping} /></View>
    </View> : null}
    {task.status === 'failed' || task.status === 'cancelled' ? <View style={[styles.notice, { backgroundColor: task.status === 'failed' ? colors.danger + '0A' : colors.surface, borderColor: task.status === 'failed' ? colors.danger + '35' : colors.border }]}>
      <Ionicons name={task.status === 'failed' ? 'alert-circle-outline' : 'stop-circle-outline'} size={24} color={color} />
      <View style={styles.noticeText}>
        <Text style={[styles.noticeTitle, { color: colors.ink }]}>{task.status === 'failed' ? 'لم تكتمل المهمة' : 'توقفت المهمة'}</Text>
        <Text style={[styles.noticeBody, { color: task.status === 'failed' ? colors.danger : colors.muted }]}>{task.error ?? (task.status === 'cancelled' ? 'توقفت المهمة بناءً على طلبك. يبقى طلبك وأي نتيجة جزئية متاحين للمراجعة.' : 'تعذر على الوكيل إكمال الطلب. يمكنك بدء طلب جديد من المحادثة.')}</Text>
        {task.status === 'failed' ? <Button compact variant="secondary" label="ابدأ طلبًا جديدًا" icon="chatbubble-outline" onPress={() => router.push(`/?agent=${task.agentId}`)} /> : null}
      </View>
    </View> : null}
    {error ? <View accessibilityRole="alert" style={[styles.error, { borderColor: colors.danger + '35', backgroundColor: colors.danger + '08' }]}>
      <Ionicons name="cloud-offline-outline" size={21} color={colors.danger} />
      <Text style={[styles.errorText, { color: colors.danger }]}>{error}</Text>
      <Button compact variant="secondary" label="أعد المحاولة" onPress={() => { void load(); }} />
    </View> : null}
    {task.result ? <View style={styles.result}>
      <SectionTitle>{partial ? 'نتيجة جزئية' : 'النتيجة'}</SectionTitle>
      <View style={[styles.resultBody, { backgroundColor: colors.surface }]}><MarkdownText testID="task-result">{task.result}</MarkdownText></View>
      {partial ? <Text style={[styles.partialNote, { color: colors.muted }]}>{active ? 'هذا ما أُنتج حتى الآن، وقد يتغير قبل اكتمال المهمة.' : 'هذا ما أُنتج قبل انتهاء المهمة؛ ليس نتيجة نهائية.'}</Text> : null}
    </View> : task.status === 'completed' ? <View style={[styles.noResult, { backgroundColor: colors.surface }]}>
      <Ionicons name="checkmark-circle-outline" size={24} color={colors.success} />
      <Text style={[styles.noResultText, { color: colors.muted }]}>اكتملت المهمة دون نص نتيجة.</Text>
    </View> : null}
    {task.artifacts.length ? <View style={styles.files}>
      <SectionTitle action={<Text style={[styles.fileCount, { color: colors.muted }]}>{formatFileCount(task.artifacts.length)}</Text>}>الملفات</SectionTitle>
      <View style={[styles.filesList, { borderTopColor: colors.border }]}>{task.artifacts.map(artifact => <View key={artifact.id} style={[styles.file, { borderBottomColor: colors.border }]}>
        <View style={styles.fileDescription}>
          <View style={[styles.fileIcon, { backgroundColor: colors.surface }]}><Ionicons name="document-text-outline" size={22} color={colors.ink} /></View>
          <View style={styles.fileText}><Text numberOfLines={2} style={[styles.fileName, { color: colors.ink }]}>{artifact.name}</Text><Text style={[styles.fileSize, { color: colors.muted }]}>{formatSize(artifact.size)}</Text></View>
        </View>
        <Button testID={`download-${artifact.name}`} compact variant="secondary" label={Platform.OS === 'web' ? 'تنزيل' : 'مشاركة'} icon={Platform.OS === 'web' ? 'download-outline' : 'share-outline'}
          disabled={Boolean(downloadingId) && downloadingId !== artifact.id} loading={downloadingId === artifact.id} onPress={() => { void saveArtifact(artifact); }} />
      </View>)}</View>
      {downloadError ? <Text accessibilityRole="alert" style={[styles.downloadError, { color: colors.danger }]}>{downloadError}</Text> : null}
    </View> : null}
    <View style={[styles.goalSection, { borderTopColor: colors.border }]}><Text style={[styles.sectionLabel, { color: colors.muted }]}>طلبك</Text><Text selectable style={[styles.goal, { color: colors.ink }]}>{task.goal}</Text></View>
    <View style={[styles.timeline, { borderTopColor: colors.border }]}>
      <Pressable testID="toggle-steps" accessibilityRole="button" aria-expanded={showSteps} accessibilityState={{ expanded: showSteps }} accessibilityLabel="تفاصيل التنفيذ" accessibilityHint={formatStepCount(task.events.length)}
        onPress={() => setShowSteps(value => !value)} style={({ hovered, pressed }) => [styles.timelineToggle, { backgroundColor: hovered ? colors.surface : 'transparent', opacity: pressed ? 0.65 : 1 }]}>
        <View style={styles.timelineHeading}><Text style={[styles.timelineTitle, { color: colors.ink }]}>تفاصيل التنفيذ</Text>{latestEvent ? <Text numberOfLines={1} style={[styles.timelineSummary, { color: colors.muted }]}>{showSteps ? 'مراحل العمل من البداية' : latestEvent.title}</Text> : null}</View>
        <View style={styles.toggleRight}><Text style={[styles.eventCount, { color: colors.muted }]}>{formatStepCount(task.events.length)}</Text><Ionicons name={showSteps ? 'chevron-up' : 'chevron-down'} size={18} color={colors.muted} /></View>
      </Pressable>
      {showSteps ? <View style={styles.events}>{task.events.length ? task.events.map((event, index) => <View key={event.id} style={styles.event}>
        <View style={styles.eventRail}><View style={[styles.eventDot, { backgroundColor: event.status === 'error' ? colors.danger : event.status === 'active' ? colors.warm : colors.success }]} />{index < task.events.length - 1 ? <View style={[styles.line, { backgroundColor: colors.border }]} /> : null}</View>
        <View style={styles.eventText}>
          <View style={styles.eventHeading}><Text style={[styles.eventTitle, { color: colors.ink }]}>{event.title}</Text><Text style={[styles.eventDate, { color: colors.muted }]}>{relativeDate(event.createdAt)}</Text></View>
          {event.detail ? <Text style={[styles.eventDetail, { color: colors.muted }]}>{event.detail}</Text> : null}
        </View>
      </View>) : <Text style={[styles.noEvents, { color: colors.muted }]}>لا توجد خطوات مسجلة بعد. ستظهر مراحل التنفيذ هنا عندما تبدأ.</Text>}</View> : null}
    </View>
  </Page>;
}

function TaskLoadingState() {
  const { colors } = useTheme();
  return <View accessible accessibilityLabel="جارٍ تحميل تفاصيل المهمة" style={styles.skeleton}>
    <View style={styles.skeletonIdentity}><View style={[styles.skeletonAvatar, { backgroundColor: colors.surface }]} /><View style={styles.skeletonIdentityText}><View style={[styles.skeletonLine, { backgroundColor: colors.surface, width: '38%' }]} /><View style={[styles.skeletonSmall, { backgroundColor: colors.surface, width: '24%' }]} /></View></View>
    <View style={[styles.skeletonResult, { backgroundColor: colors.surface }]}><View style={[styles.skeletonLine, styles.skeletonMuted, { width: '92%' }]} /><View style={[styles.skeletonLine, styles.skeletonMuted, { width: '78%' }]} /><View style={[styles.skeletonLine, styles.skeletonMuted, { width: '56%' }]} /></View>
    <View style={[styles.skeletonFile, { borderColor: colors.border }]}><View style={[styles.skeletonAvatar, styles.skeletonDocument, { backgroundColor: colors.surface }]} /><View style={[styles.skeletonLine, { backgroundColor: colors.surface, width: '48%' }]} /></View>
  </View>;
}

async function downloadArtifact(artifact: Artifact) {
  if (Platform.OS !== 'web') { await Share.share({ message: artifact.content, title: artifact.name }); return; }
  const blob = new Blob([artifact.content], { type: `${artifact.mimeType};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url; link.download = artifact.name; link.style.display = 'none';
  document.body.appendChild(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function formatSize(size: number) {
  return size < 1024 ? `${size} بايت` : `${(size / 1024).toFixed(1)} كيلوبايت`;
}

function formatStepCount(count: number) {
  if (!count) return 'لا خطوات';
  if (count === 1) return 'خطوة واحدة';
  if (count === 2) return 'خطوتان';
  return `${count} ${count <= 10 ? 'خطوات' : 'خطوة'}`;
}

function formatFileCount(count: number) {
  if (count === 1) return 'ملف واحد';
  if (count === 2) return 'ملفان';
  return `${count} ${count <= 10 ? 'ملفات' : 'ملف'}`;
}

const styles = StyleSheet.create({
  headerActions: { flexDirection: 'row', gap: space.xs },
  identity: { flexDirection: 'row', gap: space.md, alignItems: 'center' },
  archive: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  identityText: { flex: 1, minWidth: 0, gap: space.xs, alignItems: 'flex-start' },
  agentName: { fontFamily: font, fontSize: type.body, fontWeight: '500', lineHeight: 25, textAlign: 'right', writingDirection: 'rtl' },
  statusRow: { flexDirection: 'row', gap: space.xs, alignItems: 'center' },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  status: { fontFamily: font, fontSize: type.small, fontWeight: '500' },
  percent: { fontFamily: font, fontSize: type.lead, fontWeight: '500' },
  activeWork: { gap: space.md, padding: space.lg, borderRadius: radius.lg },
  sectionLabel: { fontFamily: font, fontSize: 14, lineHeight: 22, textAlign: 'right', writingDirection: 'rtl' },
  step: { fontFamily: font, fontSize: type.body, fontWeight: '500', lineHeight: 26, textAlign: 'right', writingDirection: 'rtl' },
  track: { height: 4, borderRadius: 2, overflow: 'hidden' },
  progress: { height: 4, borderRadius: 2 },
  activeFooter: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: space.md },
  progressHint: { flex: 1, fontFamily: font, fontSize: type.small, lineHeight: 20, textAlign: 'right', writingDirection: 'rtl' },
  notice: { flexDirection: 'row', alignItems: 'flex-start', gap: space.md, padding: space.lg, borderWidth: 1, borderRadius: radius.md },
  noticeText: { flex: 1, minWidth: 0, gap: space.sm, alignItems: 'flex-start' },
  noticeTitle: { fontFamily: font, fontSize: type.body, fontWeight: '500', lineHeight: 25, textAlign: 'right', writingDirection: 'rtl' },
  noticeBody: { fontFamily: font, fontSize: type.body, lineHeight: 26, textAlign: 'right', writingDirection: 'rtl' },
  result: { gap: space.md },
  resultBody: { borderRadius: radius.lg, padding: space.xl },
  resultText: { fontFamily: font, fontSize: type.body, lineHeight: 28, textAlign: 'right', writingDirection: 'rtl' },
  partialNote: { fontFamily: font, fontSize: type.small, lineHeight: 21, textAlign: 'right', writingDirection: 'rtl' },
  noResult: { flexDirection: 'row', alignItems: 'center', gap: space.md, borderRadius: radius.md, padding: space.lg },
  noResultText: { flex: 1, fontFamily: font, fontSize: type.body, lineHeight: 26, textAlign: 'right', writingDirection: 'rtl' },
  files: { gap: space.md },
  fileCount: { fontFamily: font, fontSize: type.small, lineHeight: 20 },
  filesList: { borderTopWidth: 1 },
  file: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md, alignItems: 'center', justifyContent: 'space-between', paddingVertical: space.lg, borderBottomWidth: 1 },
  fileDescription: { flex: 1, flexBasis: 180, minWidth: 0, flexDirection: 'row', gap: space.md, alignItems: 'center' },
  fileIcon: { width: 44, height: 44, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  fileText: { flex: 1, minWidth: 0, gap: space.xs },
  fileName: { fontFamily: font, fontSize: type.body, fontWeight: '500', lineHeight: 24, textAlign: 'right', writingDirection: 'rtl' },
  fileSize: { fontFamily: font, fontSize: type.small, lineHeight: 20, textAlign: 'right' },
  downloadError: { fontFamily: font, fontSize: type.small, lineHeight: 21, textAlign: 'right', writingDirection: 'rtl' },
  goalSection: { borderTopWidth: 1, paddingTop: space.xl, gap: space.sm },
  goal: { fontFamily: font, fontSize: type.body, lineHeight: 26, textAlign: 'right', writingDirection: 'rtl' },
  timeline: { borderTopWidth: 1, paddingTop: space.sm },
  timelineToggle: { minHeight: 64, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.md, borderRadius: radius.sm, paddingHorizontal: space.sm, paddingVertical: space.sm },
  timelineHeading: { flex: 1, minWidth: 0, gap: space.xs },
  timelineTitle: { fontFamily: font, fontSize: type.body, fontWeight: '500', lineHeight: 25, textAlign: 'right', writingDirection: 'rtl' },
  timelineSummary: { fontFamily: font, fontSize: type.small, lineHeight: 20, textAlign: 'right', writingDirection: 'rtl' },
  toggleRight: { flexDirection: 'row', alignItems: 'center', gap: space.sm, flexShrink: 0 },
  eventCount: { fontFamily: font, fontSize: type.small },
  events: { paddingTop: space.xl },
  event: { flexDirection: 'row', gap: space.md, minHeight: 72 },
  eventRail: { width: 16, alignItems: 'center', gap: space.sm },
  eventDot: { width: 10, height: 10, borderRadius: 5, marginTop: space.xs },
  line: { width: 1, flex: 1, minHeight: 28 },
  eventText: { flex: 1, minWidth: 0, gap: space.xs, paddingBottom: space.lg },
  eventHeading: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: space.sm },
  eventTitle: { flex: 1, flexBasis: 160, fontFamily: font, fontSize: type.body, fontWeight: '500', lineHeight: 25, textAlign: 'right', writingDirection: 'rtl' },
  eventDate: { fontFamily: font, fontSize: type.small, lineHeight: 20 },
  eventDetail: { fontFamily: font, fontSize: 14, lineHeight: 23, textAlign: 'right', writingDirection: 'rtl' },
  noEvents: { fontFamily: font, fontSize: type.body, lineHeight: 26, padding: space.lg, textAlign: 'right', writingDirection: 'rtl' },
  error: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.md, padding: space.md, borderWidth: 1, borderRadius: radius.md },
  errorText: { flex: 1, flexBasis: 180, minWidth: 0, fontFamily: font, fontSize: type.small, lineHeight: 21, textAlign: 'right', writingDirection: 'rtl' },
  skeleton: { gap: space.xl, paddingVertical: space.sm },
  skeletonIdentity: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  skeletonAvatar: { width: 48, height: 48, borderRadius: 24 },
  skeletonIdentityText: { flex: 1, gap: space.sm },
  skeletonLine: { height: 12, borderRadius: 6 },
  skeletonSmall: { height: 10, borderRadius: 5 },
  skeletonMuted: { opacity: 0.65 },
  skeletonResult: { minHeight: 176, borderRadius: radius.lg, padding: space.xl, gap: space.lg, justifyContent: 'center' },
  skeletonFile: { minHeight: 76, flexDirection: 'row', alignItems: 'center', gap: space.md, borderTopWidth: 1, borderBottomWidth: 1 },
  skeletonDocument: { borderRadius: radius.sm },
});
