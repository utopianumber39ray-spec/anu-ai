import type { ReactNode } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { font, messageFont, radius, space, type, useTheme } from '../theme';

type Block =
  | { kind: 'heading'; level: number; text: string }
  | { kind: 'list'; ordered: boolean; items: string[] }
  | { kind: 'code'; text: string }
  | { kind: 'paragraph'; text: string };

export function MarkdownText({ children, testID, compact = false }: { children: string; testID?: string; compact?: boolean }) {
  const { colors } = useTheme();
  const blocks = parseBlocks(children);
  const body = [styles.body, compact && styles.compactBody];
  return <View testID={testID} style={[styles.document, compact && styles.compactDocument]}>{blocks.map((block, index) => {
    if (block.kind === 'heading') return <Text key={index} accessibilityRole="header" selectable style={[styles.heading, block.level === 1 ? styles.title : block.level === 2 ? styles.section : styles.subsection, { color: colors.ink }]}>{inlineText(block.text)}</Text>;
    if (block.kind === 'list') return <View key={index} style={styles.list}>{block.items.map((item, itemIndex) => <View key={itemIndex} style={styles.listItem}>
      <Text selectable style={[styles.marker, compact && styles.compactBody, { color: colors.muted }]}>{block.ordered ? `${itemIndex + 1}.` : '•'}</Text>
      <Text selectable style={[body, styles.listText, { color: colors.ink }]}>{inlineText(item)}</Text>
    </View>)}</View>;
    if (block.kind === 'code') return <View key={index} style={[styles.codeBlock, { backgroundColor: colors.elevated, borderColor: colors.border }]}><Text selectable style={[styles.code, { color: colors.ink }]}>{block.text}</Text></View>;
    return <Text key={index} selectable style={[body, { color: colors.ink }]}>{inlineText(block.text)}</Text>;
  })}</View>;
}

function parseBlocks(source: string): Block[] {
  const blocks: Block[] = [];
  let paragraph: string[] = [];
  let list: Extract<Block, { kind: 'list' }> | null = null;
  let code: string[] | null = null;
  const flush = () => {
    if (paragraph.length) blocks.push({ kind: 'paragraph', text: paragraph.join('\n') });
    if (list?.items.length) blocks.push(list);
    paragraph = [];
    list = null;
  };
  for (const line of source.replace(/\r\n?/g, '\n').split('\n')) {
    if (line.trim().startsWith('```')) {
      if (code) { blocks.push({ kind: 'code', text: code.join('\n') }); code = null; }
      else { flush(); code = []; }
      continue;
    }
    if (code) { code.push(line); continue; }
    const heading = line.match(/^\s{0,3}(#{1,3})\s+(.+)$/);
    if (heading) { flush(); blocks.push({ kind: 'heading', level: heading[1].length, text: heading[2].trim() }); continue; }
    const item = line.match(/^\s*(?:[-*+]|\d+[.)])\s+(.+)$/);
    if (item) {
      if (paragraph.length) flush();
      const ordered = /^\s*\d/.test(line);
      if (!list || list.ordered !== ordered) { flush(); list = { kind: 'list', ordered, items: [] }; }
      list.items.push(item[1].trim());
      continue;
    }
    if (!line.trim()) { flush(); continue; }
    if (list) flush();
    paragraph.push(line.trim());
  }
  if (code) blocks.push({ kind: 'code', text: code.join('\n') });
  flush();
  return blocks;
}

function inlineText(text: string): ReactNode[] {
  return text.split(/(\*\*[^*\n]+\*\*|`[^`\n]+`)/g).filter(Boolean).map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**')) return <Text key={index} style={styles.bold}>{part.slice(2, -2)}</Text>;
    if (part.startsWith('`') && part.endsWith('`')) return <Text key={index} style={styles.inlineCode}>{part.slice(1, -1)}</Text>;
    return <Text key={index}>{part}</Text>;
  });
}

const styles = StyleSheet.create({
  document: { gap: space.md },
  compactDocument: { gap: space.sm },
  compactBody: { fontFamily: messageFont, fontSize: 16, lineHeight: 24, fontWeight: '400' },
  heading: { fontFamily: font, textAlign: 'right', writingDirection: 'rtl', fontWeight: '600' },
  title: { fontSize: 21, lineHeight: 32 },
  section: { fontSize: 18, lineHeight: 28 },
  subsection: { fontSize: type.body, lineHeight: 26 },
  body: { fontFamily: font, fontSize: type.body, lineHeight: 28, textAlign: 'right', writingDirection: 'rtl' },
  list: { gap: space.sm },
  listItem: { flexDirection: 'row', alignItems: 'flex-start', gap: space.sm },
  marker: { width: 24, flexShrink: 0, fontFamily: font, fontSize: type.body, lineHeight: 28, textAlign: 'center' },
  listText: { flex: 1, minWidth: 0 },
  bold: { fontWeight: '600' },
  inlineCode: { fontFamily: Platform.select({ default: 'monospace' }), fontSize: 14, writingDirection: 'ltr' },
  codeBlock: { borderWidth: 1, borderRadius: radius.sm, padding: space.md },
  code: { fontFamily: Platform.select({ default: 'monospace' }), fontSize: 14, lineHeight: 22, textAlign: 'left', writingDirection: 'ltr' },
});
