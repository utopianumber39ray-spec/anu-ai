import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View, type ScrollViewInstance, type TextInputInstance, type TextInputKeyPressEvent } from 'react-native';
import { HoverPressable as Pressable } from '../../components/hover-pressable';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import type { Agent, AttachmentInput, Bootstrap, Message, TaskDetail } from '@anu/shared';
import { useApp } from '../../state/app-state';
import { api } from '../../lib/api';
import { font, messageFont, radius, space, type, useTheme } from '../../theme';
import { AgentAvatar } from '../../components/agent-avatar';
import { EmptyState, ErrorState, IconButton, LoadingState } from '../../components/ui';
import { ConversationActivity, ConversationWork } from '../../components/conversation-work';
import { AttachmentCard } from '../../components/attachment-card';
import { pickAttachments } from '../../lib/attachments';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Agents from './agents';
import { MarkdownText } from '../../components/markdown-text';
import { MessageBubble } from '../../components/message-bubble';

const suggestions = ['رتّب أولويات يومي في خطة بسيطة', 'احسب (8 + 4) × 2', 'اكتب ملاحظة عن أهدافي هذا الأسبوع'];

function mergeMessages(agentId: string, ...groups: Message[][]) {
  const messages = new Map<string, Message>();
  for (const message of groups.flat()) if (message.agentId === agentId) messages.set(message.id, message);
  return [...messages.values()].sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id)).slice(-200);
}

export default function Home() {
  const { colors } = useTheme();
  const { bootstrap, loading, error, refresh } = useApp();
  const params = useLocalSearchParams<{ agent?: string }>();
  if (!params.agent) return <Agents />;
  const agent = bootstrap?.agents.find(item => item.id === params.agent) ?? bootstrap?.agents.find(item => item.isPrimary) ?? bootstrap?.agents[0];
  if (loading && !bootstrap) return <View style={[styles.initial, { backgroundColor: colors.background }]}><View style={styles.initialContent}><LoadingState /></View></View>;
  if (!bootstrap) return <View style={[styles.initial, { backgroundColor: colors.background }]}><ErrorState message={error ?? 'تعذر بدء مساحة العمل.'} retry={() => { void refresh(); }} /></View>;
  if (!agent) return <View style={[styles.initial, { backgroundColor: colors.background }]}><EmptyState title="ابدأ مع وكيلك الأول" detail="اختر شخصيته وما تريد منه إنجازه." action={<Pressable accessibilityRole="button" accessibilityLabel="وكيل جديد" onPress={() => router.push('/agent/new')} style={[styles.createFirst, { backgroundColor: colors.accent }]}><Text style={[styles.createFirstText, { color: colors.onAccent }]}>اصنع وكيلًا</Text></Pressable>} /></View>;
  return <Conversation key={agent.id} agent={agent} bootstrap={bootstrap} />;
}

function Conversation({ agent, bootstrap }: { agent: Agent; bootstrap: Bootstrap }) {
  const { colors } = useTheme();
  const { refresh, submitTask } = useApp();
  const [goal, setGoal] = useState('');
  const [sending, setSending] = useState(false);
  const [picking, setPicking] = useState(false);
  const [composerFocused, setComposerFocused] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [draftFiles, setDraftFiles] = useState<AttachmentInput[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [details, setDetails] = useState<Record<string, TaskDetail>>({});
  const [conversationLoading, setConversationLoading] = useState(true);
  const [conversationError, setConversationError] = useState('');
  const scrollRef = useRef<ScrollViewInstance>(null);
  const inputRef = useRef<TextInputInstance>(null);
  const stickToBottom = useRef(true);
  const alive = useRef(true);
  const insets = useSafeAreaInsets();
  const agentId = agent.id;

  const loadMessages = useCallback(async (id: string) => {
    try {
      const result = await api.messages(id);
      const taskIds = [...new Set([
        ...result.messages.map(message => message.taskId).filter((taskId): taskId is string => Boolean(taskId)),
        ...bootstrap.tasks.filter(task => task.agentId === id).map(task => task.id),
      ])].slice(-100);
      const taskDetails = await Promise.all(taskIds.map(taskId => api.task(taskId)));
      if (!alive.current) return;
      setDetails(Object.fromEntries(taskDetails.map(task => [task.id, task])));
      setMessages(mergeMessages(id, result.messages, ...taskDetails.map(task => task.messages)));
      setConversationError('');
    } catch (reason) {
      if (alive.current) setConversationError(reason instanceof Error ? reason.message : 'تعذر تحميل المحادثة.');
    } finally { if (alive.current) setConversationLoading(false); }
  }, [bootstrap.tasks]);

  useEffect(() => {
    alive.current = true;
    stickToBottom.current = true;
    void Promise.resolve().then(() => loadMessages(agentId));
    return () => { alive.current = false; };
  }, [agentId, loadMessages]);

  const activeTasks = useMemo(() => [...bootstrap.tasks, ...Object.values(details)]
    .filter((task, index, all) => task.agentId === agentId && ['queued', 'running'].includes(task.status) && all.findIndex(other => other.id === task.id) === index)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id)), [bootstrap.tasks, details, agentId]);
  const activeKey = useMemo(() => activeTasks.map(task => task.id).sort().join(','), [activeTasks]);
  const avatarIds = useMemo(() => {
    const visible = new Set<string>();
    const running = new Set(activeTasks.map(task => task.id));
    let agentSide = false;
    for (const message of messages) {
      if (message.role === 'user') { agentSide = false; continue; }
      if (message.taskId && running.has(message.taskId)) { agentSide = false; continue; }
      if (!agentSide) visible.add(message.id);
      agentSide = true;
    }
    return visible;
  }, [messages, activeTasks]);

  useEffect(() => {
    if (!activeKey) return;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    async function poll() {
      try {
        const next = await Promise.all(activeKey.split(',').map(id => api.task(id)));
        if (stopped) return;
        setDetails(current => ({ ...current, ...Object.fromEntries(next.map(task => [task.id, task])) }));
        if (next.every(task => !['queued', 'running'].includes(task.status))) await Promise.all([refresh(), loadMessages(agentId)]);
        else timer = setTimeout(poll, 550);
      } catch (reason) {
        if (!stopped) { setConversationError(reason instanceof Error ? reason.message : 'تعذر تحديث المحادثة.'); timer = setTimeout(poll, 2200); }
      }
    }
    void poll();
    return () => { stopped = true; if (timer) clearTimeout(timer); };
  }, [activeKey, agentId, loadMessages, refresh]);

  useEffect(() => { if (stickToBottom.current) scrollRef.current?.scrollToEnd({ animated: false }); }, [messages, activeKey]);

  async function attach() {
    if (picking || sending) return;
    setPicking(true); setSubmitError('');
    try { setDraftFiles(await pickAttachments(draftFiles)); }
    catch (reason) { setSubmitError(reason instanceof Error ? reason.message : 'تعذر إرفاق الملفات.'); }
    finally { setPicking(false); }
  }

  async function send() {
    const draft = goal;
    const files = draftFiles;
    if ((!draft.trim() && !files.length) || sending) return;
    setSending(true); setSubmitError(''); stickToBottom.current = true;
    try {
      if (bootstrap.settings.haptics) await Haptics.selectionAsync().catch(() => {});
      const task = await submitTask(agent.id, draft.trim(), files);
      setGoal(current => current === draft ? '' : current);
      setDraftFiles(current => current === files ? [] : current);
      setDetails(current => ({ ...current, [task.id]: task }));
      setMessages(current => mergeMessages(agentId, current, task.messages));
      await loadMessages(agent.id);
    } catch (reason) { setSubmitError(reason instanceof Error ? reason.message : 'تعذر إرسال الرسالة.'); }
    finally { setSending(false); }
  }

  function keyPress(event: TextInputKeyPressEvent) {
    const key = event.nativeEvent as typeof event.nativeEvent & { shiftKey?: boolean; preventDefault?: () => void };
    if (Platform.OS === 'web' && key.key === 'Enter' && !key.shiftKey) { key.preventDefault?.(); void send(); }
  }
  const canSend = Boolean(goal.trim() || draftFiles.length);

  return <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={[styles.screen, { backgroundColor: colors.background, paddingTop: insets.top }]}>
    <View style={styles.header}>
      <IconButton testID="all-agents" icon="arrow-forward" label="كل الوكلاء" onPress={() => router.push('/agents')} />
      <Pressable testID="current-agent" accessibilityRole="button" accessibilityLabel={`تفاصيل ${agent.name}`} onPress={() => router.push(`/agent/${agent.id}`)} style={({ hovered, pressed }) => [styles.identity, { backgroundColor: hovered ? colors.surface : 'transparent', opacity: pressed ? 0.65 : 1 }]}>
        <View style={styles.headerAvatar}><AgentAvatar {...agent} size={28} working={false} /></View>
        <Text numberOfLines={1} style={[styles.name, { color: colors.ink }]}>{agent.name}</Text>
      </Pressable>
      <IconButton testID="open-agents" icon="create-outline" label="تعديل الوكيل" onPress={() => router.push(`/agent/${agent.id}`)} />
    </View>
    <ScrollView ref={scrollRef} style={styles.transcript} contentContainerStyle={[styles.transcriptContent, !messages.length && !conversationLoading ? styles.emptyTranscript : styles.populatedTranscript]} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}
      onScroll={event => { const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent; stickToBottom.current = contentSize.height - layoutMeasurement.height - contentOffset.y < 100; }} scrollEventThrottle={100}>
      {conversationLoading ? <LoadingState /> : null}
      {!conversationLoading && !messages.length ? <View style={styles.empty}>
        <AgentAvatar {...agent} size={64} />
        <View style={styles.emptyText}><Text accessibilityRole="header" style={[styles.emptyTitle, { color: colors.ink }]}>كيف أستطيع مساعدتك؟</Text><Text style={[styles.emptySubtitle, { color: colors.muted }]}>اكتب طلبك أو أرفق ملفًا، وسأساعدك.</Text></View>
        <View style={styles.suggestions}>{suggestions.map(suggestion => <Pressable key={suggestion} accessibilityRole="button" accessibilityLabel={suggestion} onPress={() => { setGoal(suggestion); setSubmitError(''); inputRef.current?.focus(); }} style={({ hovered, pressed }) => [styles.suggestion, { backgroundColor: hovered ? colors.accentSoft : colors.surface, opacity: pressed ? 0.65 : 1 }]}>
          <Text style={[styles.suggestionText, { color: colors.ink }]}>{suggestion}</Text><Ionicons name="arrow-up" size={17} color={colors.muted} />
        </Pressable>)}</View>
      </View> : null}
      {messages.map(message => {
        const task = message.taskId ? details[message.taskId] : undefined;
        if (message.role === 'user') return <View key={message.id} testID={`conversation-user-${message.taskId ?? message.id}`} style={styles.userRow}>
          {message.content ? <MessageBubble side="outgoing" testID={`user-bubble-${message.taskId ?? message.id}`}><Text selectable style={[styles.userText, { color: colors.onUserBubble }]}>{message.content}</Text></MessageBubble> : null}
          {task?.attachments.length ? <View style={styles.attachments}>{task.attachments.map(file => <AttachmentCard key={file.id} file={file} />)}</View> : null}
        </View>;
        if (message.taskId && task) return activeTasks.some(active => active.id === task.id) ? null : <ConversationWork key={`work-${task.id}`} agent={agent} task={task} showAvatar={avatarIds.has(message.id)} />;
        return <View key={message.id} style={styles.agentMessage}>{avatarIds.has(message.id) ? <AgentAvatar {...agent} size={24} working={false} /> : null}<MessageBubble side="incoming"><MarkdownText compact>{message.content}</MarkdownText></MessageBubble></View>;
      })}
      {activeTasks.length ? <ConversationActivity agent={agent} tasks={activeTasks} /> : null}
      {conversationError ? <View style={styles.conversationError}><Text accessibilityRole="alert" style={[styles.error, { color: colors.danger }]}>{conversationError}</Text><Pressable accessibilityRole="button" accessibilityLabel="إعادة تحميل المحادثة" onPress={() => { setConversationLoading(true); void loadMessages(agent.id); }} style={styles.retry}><Text style={[styles.retryText, { color: colors.ink }]}>إعادة المحاولة</Text></Pressable></View> : null}
    </ScrollView>
    <View style={[styles.composerArea, { paddingBottom: Math.max(insets.bottom, space.sm) }]}>
      <View style={styles.composerContent}>
        {submitError ? <View style={styles.submitErrorRow}><Text accessibilityRole="alert" style={[styles.error, styles.submitError, { color: colors.danger }]}>{submitError}</Text><Pressable accessibilityRole="button" accessibilityLabel="إعادة إرسال الرسالة" disabled={sending} onPress={() => { void send(); }} style={styles.retry}><Text style={[styles.retryText, { color: colors.ink }]}>أعد الإرسال</Text></Pressable></View> : null}
        {draftFiles.length ? <View style={styles.draftFiles}>{draftFiles.map((file, index) => <View key={`${file.name}-${index}`} style={[styles.draftFile, { backgroundColor: colors.surface }]}><Ionicons name="document-outline" size={16} color={colors.muted} /><Text numberOfLines={1} style={[styles.draftName, { color: colors.ink }]}>{file.name}</Text><Pressable accessibilityRole="button" accessibilityLabel={`إزالة ${file.name}`} onPress={() => setDraftFiles(current => current.filter((_, itemIndex) => itemIndex !== index))} style={styles.remove}><Ionicons name="close" size={17} color={colors.muted} /></Pressable></View>)}</View> : null}
        <View style={styles.composer}>
          <View style={[styles.inputShell, { backgroundColor: colors.surface, borderColor: composerFocused ? colors.focus : colors.border }]}>
            <TextInput ref={inputRef} testID="goal-input" accessibilityLabel="رسالتك" multiline numberOfLines={1} value={goal} onChangeText={value => { setGoal(value); if (submitError) setSubmitError(''); }} maxLength={5000} placeholder="اكتب رسالة…" placeholderTextColor={colors.muted} onKeyPress={keyPress} submitBehavior={Platform.OS === 'web' ? 'submit' : 'newline'}
              onFocus={() => setComposerFocused(true)} onBlur={() => setComposerFocused(false)} style={[styles.input, { color: colors.ink }]} textAlignVertical="center" />
            <Pressable testID="submit-task" accessibilityRole="button" accessibilityLabel="أرسل الرسالة" accessibilityState={{ disabled: !canSend || sending, busy: sending }} disabled={!canSend || sending} onPress={() => { void send(); }} style={({ pressed, hovered }) => [styles.send, { opacity: sending ? 0.65 : pressed ? 0.7 : hovered ? 0.88 : 1 }]}>
              <View style={[styles.sendVisual, { backgroundColor: canSend ? colors.userBubble : colors.border }]}>
                {sending ? <ActivityIndicator size="small" color={colors.onUserBubble} /> : <Ionicons name="arrow-up" size={18} color={canSend ? colors.onUserBubble : colors.muted} />}
              </View>
            </Pressable>
            <Pressable testID="attach-files" accessibilityRole="button" accessibilityLabel="إرفاق ملفات" accessibilityState={{ disabled: picking || sending, busy: picking }} disabled={picking || sending} onPress={() => { void attach(); }} style={({ hovered, pressed }) => [styles.attach, { backgroundColor: hovered ? colors.accentSoft : 'transparent', opacity: pressed || picking ? 0.5 : 1 }]}>
              {picking ? <ActivityIndicator size="small" color={colors.muted} /> : <Ionicons name="add" size={20} color={colors.ink} />}
            </Pressable>
            <View pointerEvents="none" style={[styles.attachDivider, { backgroundColor: colors.border }]} />
          </View>
        </View>
      </View>
    </View>
  </KeyboardAvoidingView>;
}

const styles = StyleSheet.create({
  screen: { flex: 1 }, initial: { flex: 1, justifyContent: 'center' }, initialContent: { width: '100%', maxWidth: 700, alignSelf: 'center', padding: space.xl },
  header: { width: '100%', maxWidth: 960, height: 56, paddingHorizontal: space.sm, flexDirection: 'row', alignItems: 'center', alignSelf: 'center', gap: space.xs },
  identity: { flex: 1, minWidth: 0, height: 52, flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 1, padding: 2, borderRadius: radius.md },
  headerAvatar: { width: 28, height: 28 },
  name: { maxWidth: '100%', fontFamily: messageFont, fontSize: 14, lineHeight: 19, fontWeight: '500', textAlign: 'center', writingDirection: 'rtl' },
  transcript: { flex: 1, overflow: 'hidden' }, transcriptContent: { width: '100%', maxWidth: 960, alignSelf: 'center', paddingHorizontal: space.lg, paddingTop: space.sm, paddingBottom: space.md, gap: space.sm, writingDirection: 'ltr' }, emptyTranscript: { flexGrow: 1, justifyContent: 'center' }, populatedTranscript: { flexGrow: 1, justifyContent: 'flex-end' },
  empty: { alignItems: 'center', gap: space.lg, paddingBottom: space.xl }, emptyText: { gap: space.xs, alignItems: 'center' }, emptyTitle: { fontFamily: messageFont, fontSize: 24, lineHeight: 36, fontWeight: '500', textAlign: 'center', writingDirection: 'rtl' }, emptySubtitle: { fontFamily: messageFont, fontSize: 14, lineHeight: 22, textAlign: 'center', writingDirection: 'rtl' },
  suggestions: { width: '100%', maxWidth: 500, gap: space.sm }, suggestion: { minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.md, borderRadius: radius.message, paddingHorizontal: space.lg, paddingVertical: space.sm }, suggestionText: { flex: 1, fontFamily: messageFont, fontSize: 14, lineHeight: 22, textAlign: 'right', writingDirection: 'rtl' },
  userRow: { width: '100%', alignItems: 'flex-end', paddingLeft: space.huge, gap: 6 }, userText: { fontFamily: messageFont, fontSize: 16, lineHeight: 24, fontWeight: '400', textAlign: 'right', writingDirection: 'rtl' },
  attachments: { width: '100%', alignItems: 'flex-end', gap: space.sm }, agentMessage: { flexDirection: 'row', alignItems: 'flex-end', alignSelf: 'flex-start', gap: space.sm, maxWidth: '92%', writingDirection: 'ltr' },
  conversationError: { alignItems: 'center', gap: space.sm }, error: { fontFamily: font, fontSize: type.small, lineHeight: 22, textAlign: 'right', writingDirection: 'rtl' }, retry: { minHeight: 44, justifyContent: 'center', paddingHorizontal: space.lg }, retryText: { fontFamily: font, fontSize: type.small, fontWeight: '500', textDecorationLine: 'underline' },
  composerArea: { paddingHorizontal: space.md, paddingTop: space.xs }, composerContent: { width: '100%', maxWidth: 960, alignSelf: 'center', gap: space.sm }, submitErrorRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm }, submitError: { flex: 1 },
  draftFiles: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }, draftFile: { maxWidth: '100%', flexDirection: 'row', alignItems: 'center', gap: space.xs, borderRadius: radius.sm, paddingRight: space.md }, draftName: { maxWidth: 220, fontFamily: font, fontSize: type.small, lineHeight: 20, textAlign: 'left', writingDirection: 'ltr' }, remove: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  composer: { minHeight: 48, flexDirection: 'row', alignItems: 'flex-end' }, inputShell: { flex: 1, minWidth: 0, minHeight: 48, borderWidth: 1, borderRadius: 24, flexDirection: 'row', alignItems: 'flex-end', writingDirection: 'ltr', padding: 2 }, input: { flex: 1, minWidth: 0, minHeight: 40, maxHeight: 112, marginLeft: 48, paddingHorizontal: space.md, paddingVertical: space.sm, fontFamily: messageFont, fontSize: 16, lineHeight: 24, fontWeight: '400', textAlign: 'right', writingDirection: 'rtl' }, send: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', flexShrink: 0 }, sendVisual: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' }, attach: { position: 'absolute', left: 2, bottom: 2, zIndex: 1, width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' }, attachDivider: { position: 'absolute', left: 46, top: 12, bottom: 12, width: 1 },
  createFirst: { minHeight: 48, borderRadius: radius.md, paddingHorizontal: space.xl, justifyContent: 'center' }, createFirstText: { fontFamily: font, fontSize: type.body, fontWeight: '500' },
});
