import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';
import { Platform } from 'react-native';
import type { AttachmentInput } from '@anu/shared';

export const attachmentLimits = { count: 10, fileBytes: 10 * 1024 * 1024, totalBytes: 25 * 1024 * 1024 };

export async function pickAttachments(existing: AttachmentInput[]): Promise<AttachmentInput[]> {
  const result = await DocumentPicker.getDocumentAsync({ multiple: true, copyToCacheDirectory: true, base64: Platform.OS === 'web', type: '*/*' });
  if (result.canceled) return existing;
  if (existing.length + result.assets.length > attachmentLimits.count) throw new Error('يمكنك إرفاق 10 ملفات كحد أقصى.');
  const additions: AttachmentInput[] = [];
  for (const asset of result.assets) {
    const encoded = asset.base64 ?? await new File(asset.uri).base64();
    const base64 = encoded.startsWith('data:') ? encoded.slice(encoded.indexOf(',') + 1) : encoded;
    const size = asset.size ?? Math.floor(base64.length * 0.75);
    if (size > attachmentLimits.fileBytes) throw new Error(`الملف ${asset.name} أكبر من 10 ميغابايت.`);
    if (existing.concat(additions).reduce((sum, file) => sum + file.base64.length, 0) + base64.length > attachmentLimits.totalBytes * 1.38) throw new Error('حجم المرفقات الإجمالي أكبر من 25 ميغابايت.');
    additions.push({ name: asset.name, mimeType: asset.mimeType || mimeForName(asset.name), base64 });
  }
  return [...existing, ...additions];
}

export function mimeForName(name: string) {
  const extension = name.split('.').pop()?.toLowerCase();
  return ({
    md: 'text/markdown', txt: 'text/plain', csv: 'text/csv', json: 'application/json', yaml: 'text/yaml', yml: 'text/yaml',
    png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif', pdf: 'application/pdf',
    js: 'text/javascript', ts: 'text/typescript', tsx: 'text/typescript', jsx: 'text/javascript', css: 'text/css', py: 'text/x-python',
  } as Record<string, string>)[extension ?? ''] ?? 'application/octet-stream';
}
