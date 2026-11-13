import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Platform, StyleSheet, Switch, Text, TextInput, View, type TextInputInstance } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { api } from '../../lib/api';
import { useApp } from '../../state/app-state';
import { font, radius, space, type, useTheme } from '../../theme';
import { Button, ErrorState, Page } from '../../components/ui';
import { HoverPressable as Pressable } from '../../components/hover-pressable';

type SettingsArea = 'appearance' | 'preferences';

export default function Profile() {
  const { colors } = useTheme();
  const { bootstrap, loading, error, refresh, updateSettings, connect } = useApp();
  const [url, setUrl] = useState(api.baseUrl);
  const [name, setName] = useState(bootstrap?.user.name ?? 'صديق ANU');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [connectionError, setConnectionError] = useState('');
  const [settingsError, setSettingsError] = useState('');
  const [settingsNotice, setSettingsNotice] = useState('');
  const [settingsSaving, setSettingsSaving] = useState(false);
  const [settingsArea, setSettingsArea] = useState<SettingsArea>('appearance');
  const [focusedField, setFocusedField] = useState<'name' | 'url' | null>(null);
  const urlInput = useRef<TextInputInstance>(null);
  const mounted = useRef(true);
  const connecting = useRef(false);
  const updating = useRef(false);
  const lastSettings = useRef<{ settings: Parameters<typeof updateSettings>[0]; area: SettingsArea } | null>(null);
  const userId = bootstrap?.user.id;
  const userName = bootstrap?.user.name;
  const [draftUserId, setDraftUserId] = useState(userId);

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  if (userId !== draftUserId) {
    setDraftUserId(userId);
    if (userName) setName(userName);
    setUrl(api.baseUrl);
  }

  if (loading && !bootstrap) return <Page title="الإعدادات"><SettingsLoading /></Page>;
  if (!bootstrap) return <Page title="الإعدادات"><ErrorState message={error ?? 'لا توجد بيانات.'} retry={() => { void refresh(); }} /></Page>;

  async function reconnect() {
    if (connecting.current) return;
    connecting.current = true;
    setSaving(true);
    setConnectionError('');
    setNotice('');
    try {
      await connect(url, name);
      if (mounted.current) setNotice('تم الاتصال وإنشاء مساحة عمل على هذا الخادم.');
    } catch (reason) {
      if (mounted.current) setConnectionError(reason instanceof Error ? reason.message : 'تعذر الاتصال.');
    } finally {
      connecting.current = false;
      if (mounted.current) setSaving(false);
    }
  }

  async function changeSettings(settings: Parameters<typeof updateSettings>[0], area: SettingsArea) {
    if (updating.current) return;
    updating.current = true;
    lastSettings.current = { settings, area };
    setSettingsArea(area);
    setSettingsSaving(true);
    setSettingsError('');
    setSettingsNotice('');
    try {
      await updateSettings(settings);
      if (mounted.current) setSettingsNotice('حُفظ التغيير على هذا الخادم.');
    } catch (reason) {
      if (mounted.current) setSettingsError(reason instanceof Error ? reason.message : 'تعذر حفظ الإعدادات.');
    } finally {
      updating.current = false;
      if (mounted.current) setSettingsSaving(false);
    }
  }

  function settingsFeedback(area: SettingsArea) {
    if (settingsArea !== area) return null;
    if (settingsSaving) return <View accessibilityRole="status" style={styles.pending}>
      <ActivityIndicator color={colors.muted} size="small" />
      <Text style={[styles.feedbackText, { color: colors.muted }]}>جارٍ حفظ التغيير…</Text>
    </View>;
    if (settingsError) return <StatusMessage tone="error" message={settingsError} onRetry={() => {
      const failed = lastSettings.current;
      if (failed) void changeSettings(failed.settings, failed.area);
    }} />;
    if (settingsNotice) return <StatusMessage tone="success" message={settingsNotice} />;
    return null;
  }

  const localModel = bootstrap.runtime.model === 'local';
  const isolated = bootstrap.runtime.mode === 'bubblewrap';

  return <Page title="الإعدادات" subtitle="خصّص تجربتك، واعرف أين تُنفَّذ مهامك.">
    <View style={styles.account}>
      <View style={[styles.accountAvatar, { backgroundColor: colors.accentSoft }]}>
        <Text accessible={false} style={[styles.accountInitial, { color: colors.ink }]}>{bootstrap.user.name.trim().charAt(0) || 'أ'}</Text>
      </View>
      <View style={styles.accountText}>
        <Text style={[styles.accountEyebrow, { color: colors.muted }]}>مساحتك الشخصية</Text>
        <Text style={[styles.accountName, { color: colors.ink }]}>{bootstrap.user.name}</Text>
        <Text style={[styles.accountCaption, { color: colors.muted }]}>وكلاؤك ومهامك وتفضيلاتك محفوظة على هذا الخادم.</Text>
      </View>
    </View>

    <Button testID="all-tasks" variant="secondary" label="كل المهام" icon="checkmark-circle-outline" onPress={() => router.push('/tasks')} />

    <View style={[styles.section, { borderTopColor: colors.border }]}>
      <SectionHeading title="المظهر" detail="اختر نمط الألوان. «النظام» يتبع إعداد جهازك تلقائيًا." />
      <View accessibilityRole="radiogroup" accessibilityLabel="نمط المظهر" style={[styles.options, { backgroundColor: colors.surface }]}>
        {([['system', 'النظام'], ['light', 'فاتح'], ['dark', 'داكن']] as const).map(([value, label]) => <View key={value} style={styles.themeOption}>
          <Button testID={`theme-${value}`} compact label={label} selected={bootstrap.settings.theme === value}
            variant={bootstrap.settings.theme === value ? 'primary' : 'ghost'} disabled={settingsSaving}
            onPress={() => { void changeSettings({ theme: value }, 'appearance'); }} />
        </View>)}
      </View>
      {settingsFeedback('appearance')}
    </View>

    <View style={[styles.section, { borderTopColor: colors.border }]}>
      <SectionHeading title="التفضيلات" detail="اضبط الحركة والاستجابة اللمسية بما يناسبك." />
      <View>
        <SettingRow label="حركة أقل" detail="يقلّل الانتقالات والحركة الزخرفية، ويعمل مع إعداد تقليل الحركة في نظامك."
          value={bootstrap.settings.reducedMotion} disabled={settingsSaving}
          onChange={value => { void changeSettings({ reducedMotion: value }, 'preferences'); }} />
        <View style={[styles.rowDivider, { backgroundColor: colors.border }]} />
        <SettingRow label="اهتزاز اللمس" detail={Platform.OS === 'web'
          ? 'لا يهتز الجهاز على الويب؛ يُطبَّق الخيار عند استخدام التطبيق على جهاز يدعم الاهتزاز.'
          : 'استجابة لمسية خفيفة عند بدء المهام على الأجهزة المدعومة.'}
          value={bootstrap.settings.haptics} disabled={settingsSaving}
          onChange={value => { void changeSettings({ haptics: value }, 'preferences'); }} />
      </View>
      {settingsFeedback('preferences')}
    </View>

    <View style={[styles.section, { borderTopColor: colors.border }]}>
      <SectionHeading title="كيف تُنفَّذ المهام" detail="هذه هي بيئة التنفيذ والنموذج على الخادم الحالي." />
      <View>
        <RuntimeRow icon="cube-outline" label="بيئة التنفيذ" value={isolated ? 'مساحة معزولة' : 'عملية مقيدة'}
          detail={isolated
            ? 'تعمل المهام داخل مساحة معزولة عن بقية النظام.'
            : 'تعمل المهام بصلاحيات مقيدة؛ وهذا لا يوفّر مستوى العزل نفسه الذي توفّره المساحة المعزولة.'} />
        <View style={[styles.rowDivider, { backgroundColor: colors.border }]} />
        <RuntimeRow icon="hardware-chip-outline" label="النموذج" value={localModel ? 'المحرك المحلي' : bootstrap.runtime.model}
          detail={localModel
            ? 'ينفّذ الخطط والملاحظات والحسابات والملفات المدعومة محليًا، من دون بحث ويب أو نموذج سحابي عام.'
            : 'ينفّذ هذا النموذج المهام عبر الخادم. يبقى مفتاح النموذج على الجهاز المضيف ولا يُحقن في مساحة تنفيذ المهمة.'} />
      </View>
    </View>

    <View style={[styles.section, { borderTopColor: colors.border }]}>
      <SectionHeading title="الاتصال بالخادم" detail="استخدم خادم ANU آخر عندما تريد مساحة شخصية منفصلة." />
      <View style={[styles.currentServer, { backgroundColor: colors.surface }]}>
        <Ionicons name="server-outline" size={20} color={colors.muted} />
        <View style={styles.currentServerText}>
          <Text style={[styles.label, { color: colors.muted }]}>الخادم الحالي</Text>
          <Text accessibilityLabel={`الخادم الحالي ${api.baseUrl}`} numberOfLines={1} style={[styles.serverUrl, { color: colors.ink }]}>{api.baseUrl}</Text>
        </View>
      </View>
      <Text style={[styles.explain, { color: colors.muted }]}>ينشئ تغيير الخادم مساحة عمل جديدة، ولا ينقل بيانات مساحتك الحالية. على الهاتف، يشير 127.0.0.1 إلى الهاتف نفسه؛ استخدم عنوان جهاز الخادم في الشبكة.</Text>
      <View style={styles.field}>
        <Text style={[styles.fieldLabel, { color: colors.ink }]}>اسمك في المساحة الجديدة</Text>
        <TextInput accessibilityLabel="الاسم" value={name} onChangeText={setName} editable={!saving}
          placeholder="اسمك" placeholderTextColor={colors.muted} returnKeyType="next"
          onFocus={() => setFocusedField('name')} onBlur={() => setFocusedField(null)}
          onSubmitEditing={() => urlInput.current?.focus()}
          style={[styles.input, { color: colors.ink, borderColor: colors.border, backgroundColor: colors.surface, outlineColor: colors.ink }, focusedField === 'name' && styles.inputFocused]} />
      </View>
      <View style={styles.field}>
        <Text style={[styles.fieldLabel, { color: colors.ink }]}>عنوان الخادم</Text>
        <TextInput ref={urlInput} testID="api-url" accessibilityLabel="عنوان الخادم" autoCapitalize="none" autoCorrect={false}
          keyboardType="url" value={url} onChangeText={setUrl} editable={!saving}
          placeholder="https://example.com" placeholderTextColor={colors.muted} returnKeyType="go"
          onFocus={() => setFocusedField('url')} onBlur={() => setFocusedField(null)} onSubmitEditing={() => { void reconnect(); }}
          style={[styles.input, styles.urlInput, { color: colors.ink, borderColor: colors.border, backgroundColor: colors.surface, outlineColor: colors.ink }, focusedField === 'url' && styles.inputFocused]} />
        <Text style={[styles.fieldHint, { color: colors.muted }]}>عنوان HTTP أو HTTPS فقط، من دون اسم مستخدم أو كلمة مرور.</Text>
      </View>
      {connectionError ? <StatusMessage tone="error" message={connectionError} /> : null}
      {notice ? <StatusMessage tone="success" message={notice} /> : null}
      <Button label="اتصل بالخادم" icon="link" onPress={() => { void reconnect(); }} loading={saving} />
    </View>

    <View style={[styles.security, { backgroundColor: colors.surface }]}>
      <Ionicons name="shield-checkmark-outline" size={22} color={colors.muted} />
      <View style={styles.securityText}>
        <Text style={[styles.securityTitle, { color: colors.ink }]}>الجلسة والمفاتيح</Text>
        <Text style={[styles.explain, { color: colors.muted }]}>{Platform.OS === 'web'
          ? 'تُحفظ الجلسة في تخزين هذا المتصفح. لا يعرض التطبيق رمز الجلسة ولا يطلب مفاتيح النموذج؛ فهي تبقى على الجهاز المضيف للخادم.'
          : 'تُحفظ الجلسة في التخزين الآمن على هذا الجهاز. لا يعرض التطبيق رمز الجلسة ولا يطلب مفاتيح النموذج؛ فهي تبقى على الجهاز المضيف للخادم.'}</Text>
      </View>
    </View>
  </Page>;
}

function SectionHeading({ title, detail }: { title: string; detail: string }) {
  const { colors } = useTheme();
  return <View style={styles.sectionHeading}>
    <Text accessibilityRole="header" style={[styles.sectionTitle, { color: colors.ink }]}>{title}</Text>
    <Text style={[styles.explain, { color: colors.muted }]}>{detail}</Text>
  </View>;
}

function SettingRow({ label, detail, value, disabled, onChange }: {
  label: string; detail: string; value: boolean; disabled: boolean; onChange: (value: boolean) => void;
}) {
  const { colors } = useTheme();
  return <View style={styles.setting}>
    <View style={styles.settingText}>
      <Text style={[styles.value, { color: colors.ink }]}>{label}</Text>
      <Text style={[styles.explain, { color: colors.muted }]}>{detail}</Text>
    </View>
    {Platform.OS === 'web' ? <Pressable testID={`setting-${label}`} accessibilityRole="switch" accessibilityLabel={label}
      accessibilityHint={detail} aria-checked={value} accessibilityState={{ checked: value, disabled, busy: disabled }} disabled={disabled}
      onPress={() => onChange(!value)} style={({ hovered, pressed }) => [styles.switchTarget, {
        backgroundColor: hovered ? colors.accentSoft : 'transparent', opacity: disabled ? 0.5 : pressed ? 0.7 : 1,
      }]}>
      <View style={[styles.webSwitchTrack, { backgroundColor: value ? colors.accent : colors.border }]}>
        <View style={[styles.webSwitchThumb, { backgroundColor: colors.elevated, alignSelf: value ? 'flex-end' : 'flex-start' }]} />
      </View>
    </Pressable> : <Switch testID={`setting-${label}`} accessibilityLabel={label} accessibilityHint={detail}
      accessibilityState={{ checked: value, disabled }} value={value} onValueChange={onChange} disabled={disabled}
      hitSlop={12} trackColor={{ true: colors.accent, false: colors.border }} thumbColor={colors.elevated} />}
  </View>;
}

function RuntimeRow({ icon, label, value, detail }: {
  icon: keyof typeof Ionicons.glyphMap; label: string; value: string; detail: string;
}) {
  const { colors } = useTheme();
  return <View style={styles.runtimeRow}>
    <View style={[styles.runtimeIcon, { backgroundColor: colors.surface }]}><Ionicons name={icon} size={21} color={colors.muted} /></View>
    <View style={styles.runtimeText}>
      <Text style={[styles.label, { color: colors.muted }]}>{label}</Text>
      <Text style={[styles.value, { color: colors.ink }]}>{value}</Text>
      <Text style={[styles.explain, { color: colors.muted }]}>{detail}</Text>
    </View>
  </View>;
}

function StatusMessage({ tone, message, onRetry }: { tone: 'error' | 'success'; message: string; onRetry?: () => void }) {
  const { colors } = useTheme();
  const color = tone === 'error' ? colors.danger : colors.success;
  return <View style={[styles.statusMessage, { backgroundColor: color + '10' }]}>
    <View style={styles.statusContent}>
      <Ionicons name={tone === 'error' ? 'alert-circle-outline' : 'checkmark-circle-outline'} size={20} color={color} />
      <Text accessibilityRole={tone === 'error' ? 'alert' : 'status'} style={[styles.feedbackText, styles.statusText, { color }]}>{message}</Text>
    </View>
    {onRetry ? <Button compact variant="ghost" label="أعد المحاولة" icon="refresh" onPress={onRetry} /> : null}
  </View>;
}

function SettingsLoading() {
  const { colors } = useTheme();
  return <View accessibilityLabel="جارٍ تحميل الإعدادات" style={styles.loading}>
    <View style={styles.loadingAccount}>
      <View style={[styles.loadingAvatar, { backgroundColor: colors.surface }]} />
      <View style={styles.loadingLines}>
        <View style={[styles.loadingLine, { backgroundColor: colors.surface, width: '38%' }]} />
        <View style={[styles.loadingLine, styles.loadingSmall, { backgroundColor: colors.surface, width: '62%' }]} />
      </View>
    </View>
    {[0, 1, 2].map(item => <View key={item} style={[styles.loadingSection, { borderTopColor: colors.border }]}>
      <View style={[styles.loadingLine, { backgroundColor: colors.surface, width: '30%' }]} />
      <View style={[styles.loadingLine, styles.loadingSmall, { backgroundColor: colors.surface, width: '72%' }]} />
      <View style={[styles.loadingControl, { backgroundColor: colors.surface }]} />
    </View>)}
  </View>;
}

const styles = StyleSheet.create({
  account: { minHeight: 88, flexDirection: 'row', alignItems: 'center', gap: space.lg, paddingVertical: space.sm },
  accountAvatar: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  accountInitial: { fontFamily: font, fontSize: type.lead, lineHeight: 28, fontWeight: '500' },
  accountText: { flex: 1, gap: space.xs },
  accountEyebrow: { fontFamily: font, fontSize: type.small, lineHeight: 20, textAlign: 'right', writingDirection: 'rtl' },
  accountName: { fontFamily: font, fontSize: type.lead, lineHeight: 28, fontWeight: '500', textAlign: 'right', writingDirection: 'rtl' },
  accountCaption: { fontFamily: font, fontSize: type.small, lineHeight: 20, textAlign: 'right', writingDirection: 'rtl' },
  section: { borderTopWidth: 1, paddingTop: space.xxl, gap: space.xl },
  sectionHeading: { gap: space.sm },
  sectionTitle: { fontFamily: font, fontSize: type.lead, lineHeight: 28, fontWeight: '500', textAlign: 'right', writingDirection: 'rtl' },
  options: { width: '100%', flexDirection: 'row', gap: space.xs, padding: space.xs, borderRadius: radius.md },
  themeOption: { flex: 1 },
  setting: { minHeight: 88, flexDirection: 'row', alignItems: 'center', gap: space.lg, paddingVertical: space.md },
  settingText: { flex: 1, gap: space.xs },
  switchTarget: { width: 44, height: 44, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center' },
  webSwitchTrack: { width: 40, height: 24, borderRadius: radius.md, padding: 2, flexDirection: 'row', writingDirection: 'ltr' },
  webSwitchThumb: { width: 20, height: 20, borderRadius: 10 },
  rowDivider: { height: 1 },
  runtimeRow: { flexDirection: 'row', alignItems: 'flex-start', gap: space.md, paddingVertical: space.lg },
  runtimeIcon: { width: 44, height: 44, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  runtimeText: { flex: 1, gap: space.xs },
  label: { fontFamily: font, fontSize: type.small, lineHeight: 20, textAlign: 'right', writingDirection: 'rtl' },
  value: { fontFamily: font, fontSize: type.body, lineHeight: 26, fontWeight: '500', textAlign: 'right', writingDirection: 'rtl' },
  explain: { fontFamily: font, fontSize: 14, lineHeight: 23, textAlign: 'right', writingDirection: 'rtl' },
  currentServer: { minHeight: 64, borderRadius: radius.md, padding: space.md, flexDirection: 'row', alignItems: 'center', gap: space.md },
  currentServerText: { flex: 1, gap: space.xs },
  serverUrl: { fontFamily: font, fontSize: type.body, lineHeight: 24, textAlign: 'left', writingDirection: 'ltr' },
  field: { gap: space.sm },
  fieldLabel: { fontFamily: font, fontSize: type.body, lineHeight: 26, fontWeight: '500', textAlign: 'right', writingDirection: 'rtl' },
  fieldHint: { fontFamily: font, fontSize: type.small, lineHeight: 20, textAlign: 'right', writingDirection: 'rtl' },
  input: { minHeight: 52, borderWidth: 1, borderRadius: radius.md, paddingHorizontal: space.lg, fontFamily: font, fontSize: type.body, textAlign: 'right', writingDirection: 'rtl', outlineStyle: 'solid', outlineWidth: 0, outlineOffset: 2 },
  inputFocused: { outlineWidth: 2 },
  urlInput: { textAlign: 'left', writingDirection: 'ltr' },
  pending: { minHeight: 24, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: space.sm },
  feedbackText: { fontFamily: font, fontSize: 14, lineHeight: 22, textAlign: 'right', writingDirection: 'rtl' },
  statusMessage: { borderRadius: radius.md, paddingHorizontal: space.md, paddingVertical: space.sm, gap: space.xs },
  statusContent: { flexDirection: 'row', alignItems: 'flex-start', gap: space.sm, paddingVertical: space.xs },
  statusText: { flex: 1 },
  security: { borderRadius: radius.md, padding: space.lg, flexDirection: 'row', alignItems: 'flex-start', gap: space.md },
  securityText: { flex: 1, gap: space.xs },
  securityTitle: { fontFamily: font, fontSize: type.body, lineHeight: 26, fontWeight: '500', textAlign: 'right', writingDirection: 'rtl' },
  loading: { gap: space.xl },
  loadingAccount: { minHeight: 88, flexDirection: 'row', alignItems: 'center', gap: space.lg },
  loadingAvatar: { width: 56, height: 56, borderRadius: 28 },
  loadingLines: { flex: 1, gap: space.md },
  loadingLine: { height: 12, borderRadius: radius.sm },
  loadingSmall: { height: 10, opacity: 0.7 },
  loadingSection: { borderTopWidth: 1, paddingTop: space.xxl, gap: space.lg },
  loadingControl: { height: 52, borderRadius: radius.md, opacity: 0.7 },
});
