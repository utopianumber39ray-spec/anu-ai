import { StyleSheet, Text, View } from 'react-native';
import type { Agent, Task, TaskDetail } from '@anu/shared';
import { messageFont, space, useTheme } from '../theme';
import { AgentAvatar } from './agent-avatar';
import { MarkdownText } from './markdown-text';
import { AttachmentCard } from './attachment-card';
import { MessageBubble } from './message-bubble';

export function ConversationActivity({ agent }: { agent: Agent }) {
  const { colors } = useTheme();
  return <View testID="conversation-activity" style={styles.activity}>
    <AgentAvatar {...agent} size={28} working />
    <Text accessibilityRole="status" style={[styles.working, { color: colors.muted }]}>{agent.name} يعمل…</Text>
  </View>;
}

export function ConversationWork({ agent, task }: { agent: Agent; task: Task & Partial<Pick<TaskDetail, 'artifacts' | 'attachments' | 'messages'>> }) {
  const { colors } = useTheme();
  const content = task.messages?.find(message => message.role === 'agent')?.content ?? task.result;
  const artifacts = task.artifacts?.filter(file => file.kind === 'output') ?? [];
  return <View testID={`conversation-agent-${task.id}`} style={styles.wrap}>
    <View style={styles.avatar}><AgentAvatar {...agent} size={28} working={false} /></View>
    <View style={styles.work}>
      {content ? <MessageBubble side="incoming" testID={`agent-bubble-${task.id}`}><MarkdownText compact testID={`conversation-result-${task.id}`}>{content}</MarkdownText></MessageBubble> : null}
      {task.status === 'failed' && !content ? <MessageBubble side="incoming"><Text accessibilityRole="alert" style={[styles.result, { color: colors.ink }]}>لم أتمكن من إكمال هذا الطلب. يمكنك إعادة المحاولة.</Text></MessageBubble> : null}
      {task.status === 'cancelled' && !content ? <MessageBubble side="incoming"><Text style={[styles.result, { color: colors.muted }]}>توقفت عن العمل على هذا الطلب.</Text></MessageBubble> : null}
      {artifacts.length ? <View style={styles.files}>{artifacts.map(file => <AttachmentCard key={file.id} file={file} />)}</View> : null}
    </View>
  </View>;
}

const styles = StyleSheet.create({
  activity: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: space.sm, minHeight: 36, paddingHorizontal: space.xs, writingDirection: 'ltr' },
  wrap: { flexDirection: 'row', alignItems: 'flex-end', alignSelf: 'flex-start', gap: space.sm, maxWidth: '92%', writingDirection: 'ltr' },
  avatar: { width: 28, paddingBottom: 2 },
  work: { flexShrink: 1, minWidth: 0, gap: space.sm, alignItems: 'flex-start' },
  working: { fontFamily: messageFont, fontSize: 15, lineHeight: 22, fontWeight: '400', textAlign: 'right', writingDirection: 'rtl' },
  result: { fontFamily: messageFont, fontSize: 17, lineHeight: 24, fontWeight: '400', textAlign: 'right', writingDirection: 'rtl' },
  files: { gap: space.sm },
});
