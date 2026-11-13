import { File, Paths } from 'expo-file-system';
import { Platform, Share } from 'react-native';
import type { Artifact } from '@anu/shared';

export function artifactIsBase64(file: Artifact) {
  return file.kind === 'input';
}

export function artifactDataUrl(file: Artifact) {
  return `data:${file.mimeType};base64,${artifactIsBase64(file) ? file.content : encodeBase64(file.content)}`;
}

export function artifactText(file: Artifact) {
  if (!artifactIsBase64(file)) return file.content;
  if (typeof TextDecoder === 'undefined') throw new Error('لا يمكن قراءة هذا الملف كنص على هذا الجهاز.');
  return new TextDecoder('utf-8', { fatal: true }).decode(decodeBase64(file.content));
}

export async function saveArtifact(file: Artifact) {
  if (Platform.OS === 'web') {
    const blob = new Blob([artifactIsBase64(file) ? decodeBase64(file.content) : file.content], { type: file.mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url; link.download = file.name; link.style.display = 'none';
    document.body.appendChild(link); link.click(); link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return;
  }
  const local = new File(Paths.cache, `anu-${file.id}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`);
  if (local.exists) local.delete();
  local.write(artifactIsBase64(file) ? file.content : encodeBase64(file.content), { encoding: 'base64' });
  if (await local.canPreview({ mimeType: file.mimeType })) await local.preview({ mimeType: file.mimeType, title: file.name });
  else await Share.share({ url: local.uri, message: local.uri, title: file.name });
}

function decodeBase64(value: string) {
  const binary = globalThis.atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index++) bytes[index] = binary.charCodeAt(index);
  return bytes;
}

function encodeBase64(value: string) {
  const bytes = new TextEncoder().encode(value);
  let binary = '';
  for (let index = 0; index < bytes.length; index += 8192) binary += String.fromCharCode(...bytes.subarray(index, index + 8192));
  return globalThis.btoa(binary);
}
