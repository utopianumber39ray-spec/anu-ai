import { StyleSheet, Text, View } from 'react-native';
import type { Agent, Task, TaskDetail } from '@anu/shared';
import { messageFont, space, useTheme } from '../theme';
import { AgentAvatar } from './agent-avatar';
import { MarkdownText } from './markdown-text';
import { AttachmentCard } from './attachment-card';
import { MessageBubble } from './message-bubble';

const activityDetails: Record<string, string> = {
  'في قائمة العمل': 'طلبك في قائمة العمل، وسأبدأ به فورًا.',
  'فهم الهدف': 'أقرأ طلبك وأحدد النتيجة المطلوبة.',
  'يعمل الآن': 'أجهز مساحة العمل وأبدأ التنفيذ.',
  'يكوّن الإجابة': 'أصيغ الإجابة وأراجع ما يلزم لإكمالها.',
  'يتحقق من الحساب': 'أتحقق من الحساب ودقة النتيجة.',
  'يبحث عن المعلومات': 'أبحث عن المعلومات اللازمة للإجابة.',
  'يراجع الملف': 'أراجع محتوى الملف المرتبط بالطلب.',
  'يجهز الملف': 'أجهز الملف الذي سأسلمه مع النتيجة.',
  'يراجع المرفقات': 'أجهز المرفقات لتتمكن من معاينتها.',
  'يرتب النتيجة': 'أرتب النتيجة النهائية الآن.',
};

export function ConversationActivity({ agent, tasks }: { agent: Agent; tasks: Task[] }) {
  const { colors } = useTheme();
  const current = tasks.find(task => task.status === 'running') ?? tasks[0];
  const detail = activityDetails[current.currentStep] ?? 'أواصل تنفيذ طلبك وأرتب النتيجة.';
  return <View testID="conversation-activity" accessibilityRole="status" style={styles.activity}>
    <AgentAvatar {...agent} size={24} working />
    <View style={styles.activityText}>
      <Text style={[styles.working, { color: colors.ink }]}>{agent.name} يعمل…</Text>
      <Text testID="conversation-activity-detail" style={[styles.activityDetail, { color: colors.muted }]}>{detail}</Text>
    </View>
  </View>;
}

export function ConversationWork({ agent, task, showAvatar = true }: { agent: Agent; task: Task & Partial<Pick<TaskDetail, 'artifacts' | 'attachments' | 'messages'>>; showAvatar?: boolean }) {
  const { colors } = useTheme();
  const content = task.messages?.find(message => message.role === 'agent')?.content ?? task.result;
  const artifacts = task.artifacts?.filter(file => file.kind === 'output') ?? [];
  return <View testID={`conversation-agent-${task.id}`} style={styles.wrap}>
    {showAvatar ? <View style={styles.avatar}><AgentAvatar {...agent} size={24} working={false} /></View> : null}
    <View style={styles.work}>
      {content ? <MessageBubble side="incoming" testID={`agent-bubble-${task.id}`}><MarkdownText compact testID={`conversation-result-${task.id}`}>{content}</MarkdownText></MessageBubble> : null}
      {task.status === 'failed' && !content ? <MessageBubble side="incoming"><Text accessibilityRole="alert" style={[styles.result, { color: colors.ink }]}>لم أتمكن من إكمال هذا الطلب. يمكنك إعادة المحاولة.</Text></MessageBubble> : null}
      {task.status === 'cancelled' && !content ? <MessageBubble side="incoming"><Text style={[styles.result, { color: colors.muted }]}>توقفت عن العمل على هذا الطلب.</Text></MessageBubble> : null}
      {artifacts.length ? <View style={styles.files}>{artifacts.map(file => <AttachmentCard key={file.id} file={file} />)}</View> : null}
    </View>
  </View>;
}

const styles = StyleSheet.create({
  activity: { flexDirection: 'row', alignItems: 'flex-start', alignSelf: 'flex-start', gap: space.sm, maxWidth: '92%', paddingHorizontal: space.xs, writingDirection: 'ltr' },
  activityText: { flexShrink: 1, minWidth: 0, gap: 2 },
  activityDetail: { fontFamily: messageFont, fontSize: 13, lineHeight: 20, fontWeight: '400', textAlign: 'right', writingDirection: 'rtl' },
  wrap: { flexDirection: 'row', alignItems: 'flex-end', alignSelf: 'flex-start', gap: space.sm, maxWidth: '92%', writingDirection: 'ltr' },
  avatar: { width: 24, paddingBottom: 2 },
  work: { flexShrink: 1, minWidth: 0, gap: space.sm, alignItems: 'flex-start' },
  working: { fontFamily: messageFont, fontSize: 14, lineHeight: 20, fontWeight: '500', textAlign: 'right', writingDirection: 'rtl' },
  result: { fontFamily: messageFont, fontSize: 16, lineHeight: 24, fontWeight: '400', textAlign: 'right', writingDirection: 'rtl' },
  files: { gap: space.sm },
});
