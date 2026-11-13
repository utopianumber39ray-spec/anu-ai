import { createElement, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Image, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import type { Artifact } from '@anu/shared';
import { api } from '../../lib/api';
import { artifactDataUrl, artifactText, saveArtifact } from '../../lib/file-actions';
import { BackButton, Button, ErrorState, Page } from '../../components/ui';
import { MarkdownText } from '../../components/markdown-text';
import { formatSize } from '../../components/attachment-card';
import { font, radius, space, type, useTheme } from '../../theme';

export default function FilePreview() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useTheme();
  const [file, setFile] = useState<Artifact | null>(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const alive = useRef(true);
  const load = useCallback(async () => {
    try { const next = await api.artifact(id); if (alive.current) { setFile(next); setError(''); } }
    catch (reason) { if (alive.current) setError(reason instanceof Error ? reason.message : 'تعذر فتح الملف.'); }
  }, [id]);
  useEffect(() => { alive.current = true; void Promise.resolve().then(load); return () => { alive.current = false; }; }, [load]);
  const save = async () => {
    if (!file || saving) return;
    setSaving(true); setError('');
    try { await saveArtifact(file); } catch (reason) { if (alive.current) setError(reason instanceof Error ? reason.message : 'تعذر حفظ الملف.'); }
    finally { if (alive.current) setSaving(false); }
  };
  if (!file && !error) return <Page title="الملف"><View style={[styles.loading, { backgroundColor: colors.surface }]} /></Page>;
  if (!file) return <Page title="الملف"><ErrorState message={error} retry={() => { void load(); }} /></Page>;
  return <Page chrome={false} title={file.name} subtitle={formatSize(file.size)} action={<View style={styles.actions}><BackButton /><Button testID="download-artifact" compact label={Platform.OS === 'web' ? 'تنزيل' : 'فتح / مشاركة'} icon={Platform.OS === 'web' ? 'download-outline' : 'share-outline'} loading={saving} onPress={() => { void save(); }} /></View>}>
    {error ? <Text accessibilityRole="alert" style={[styles.error, { color: colors.danger }]}>{error}</Text> : null}
    <Preview file={file} />
  </Page>;
}

function Preview({ file }: { file: Artifact }) {
  const { colors } = useTheme();
  const text = useMemo(() => { try { return artifactText(file); } catch { return null; } }, [file]);
  const extension = file.name.split('.').pop()?.toLowerCase() ?? '';
  if (file.mimeType.startsWith('image/') && ['png', 'jpg', 'jpeg', 'webp', 'gif'].includes(extension)) return <View style={[styles.imageFrame, { backgroundColor: colors.surface }]}><Image testID="image-preview" accessibilityLabel={file.name} source={{ uri: artifactDataUrl(file) }} style={styles.image} resizeMode="contain" /></View>;
  if (file.mimeType === 'application/pdf' || extension === 'pdf') {
    if (Platform.OS === 'web') return <View testID="pdf-preview" style={[styles.pdf, { borderColor: colors.border }]}>{createElement('iframe', { src: artifactDataUrl(file), title: file.name, style: { width: '100%', height: '100%', border: 0 } })}</View>;
    return <Unavailable detail="يمكنك فتح ملف PDF في عارض جهازك من زر المشاركة." />;
  }
  if (extension === 'md' || file.mimeType === 'text/markdown') return <View testID="markdown-preview"><MarkdownText>{text ?? ''}</MarkdownText></View>;
  if ((file.mimeType === 'application/json' || extension === 'json') && text !== null) {
    let formatted = text;
    try { formatted = JSON.stringify(JSON.parse(text), null, 2); } catch {}
    return <Code text={formatted} testID="json-preview" />;
  }
  if ((file.mimeType === 'text/csv' || extension === 'csv') && text !== null) return <Csv text={text} />;
  if (text !== null && (file.mimeType.startsWith('text/') || ['js', 'jsx', 'ts', 'tsx', 'css', 'py', 'java', 'c', 'cpp', 'sh'].includes(extension))) return <Code text={text.slice(0, 500_000)} testID="text-preview" />;
  return <Unavailable detail="لا تتوفر معاينة مدمجة لهذه الصيغة. يمكنك تنزيل الملف أو مشاركته." />;
}

function Code({ text, testID }: { text: string; testID: string }) {
  const { colors } = useTheme();
  return <ScrollView horizontal style={[styles.code, { backgroundColor: colors.surface, borderColor: colors.border }]}><Text testID={testID} selectable style={[styles.codeText, { color: colors.ink }]}>{text}</Text></ScrollView>;
}

function Csv({ text }: { text: string }) {
  const { colors } = useTheme();
  const rows = useMemo(() => parseCsv(text).slice(0, 500), [text]);
  return <ScrollView horizontal showsHorizontalScrollIndicator><View testID="csv-preview" style={[styles.table, { borderColor: colors.border }]}>{rows.map((row, rowIndex) => <View key={rowIndex} style={[styles.row, { backgroundColor: rowIndex === 0 ? colors.surface : 'transparent', borderBottomColor: colors.border }]}>{row.map((cell, cellIndex) => <View key={cellIndex} style={[styles.cell, { borderLeftColor: colors.border }]}><Text selectable style={[styles.cellText, { color: colors.ink }]}>{cell}</Text></View>)}</View>)}</View></ScrollView>;
}

function Unavailable({ detail }: { detail: string }) {
  const { colors } = useTheme();
  return <View style={styles.unavailable}><Ionicons name="document-outline" size={40} color={colors.muted} /><Text style={[styles.unavailableText, { color: colors.muted }]}>{detail}</Text></View>;
}

export function parseCsv(source: string) {
  const rows: string[][] = [];
  let row: string[] = [], cell = '', quoted = false;
  for (let index = 0; index <= source.length; index++) {
    const char = source[index] ?? '\n';
    if (char === '"' && quoted && source[index + 1] === '"') { cell += '"'; index++; }
    else if (char === '"') quoted = !quoted;
    else if (char === ',' && !quoted) { row.push(cell); cell = ''; }
    else if ((char === '\n' || char === '\r') && !quoted) {
      if (char === '\r' && source[index + 1] === '\n') index++;
      row.push(cell); rows.push(row); row = []; cell = '';
    } else cell += char;
  }
  return rows.filter(item => item.some(value => value.length));
}

const styles = StyleSheet.create({
  actions: { flexDirection: 'row', gap: space.sm }, loading: { height: 360, borderRadius: radius.lg },
  error: { fontFamily: font, fontSize: type.body, lineHeight: 25, textAlign: 'right', writingDirection: 'rtl' },
  imageFrame: { width: '100%', height: 560, maxHeight: 720, borderRadius: radius.md, overflow: 'hidden' }, image: { width: '100%', height: '100%' },
  pdf: { width: '100%', height: 680, borderWidth: 1, borderRadius: radius.md, overflow: 'hidden' },
  code: { borderWidth: 1, borderRadius: radius.md, padding: space.lg }, codeText: { fontFamily: Platform.select({ default: 'monospace' }), fontSize: 14, lineHeight: 23, textAlign: 'left', writingDirection: 'ltr' },
  table: { borderWidth: 1, borderRadius: radius.sm, overflow: 'hidden' }, row: { flexDirection: 'row', borderBottomWidth: 1 }, cell: { minWidth: 150, maxWidth: 320, padding: space.md, borderLeftWidth: 1 }, cellText: { fontFamily: font, fontSize: 14, lineHeight: 22, textAlign: 'left', writingDirection: 'ltr' },
  unavailable: { alignItems: 'center', gap: space.lg, paddingVertical: space.huge }, unavailableText: { maxWidth: 420, fontFamily: font, fontSize: type.body, lineHeight: 27, textAlign: 'center', writingDirection: 'rtl' },
});
