import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

const MAX_DOCUMENT_BYTES = 10 * 1024 * 1024;

/** Offers a text file to the user: the share sheet on phones, a download on web. */
export async function shareTextFile(name: string, text: string): Promise<void> {
  if (Platform.OS === 'web') {
    const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
    const link = Object.assign(document.createElement('a'), { href: url, download: name });
    link.click();
    URL.revokeObjectURL(url);
    return;
  }
  const file = new File(Paths.cache, name);
  file.create({ overwrite: true });
  file.write(text);
  await Sharing.shareAsync(file.uri, { mimeType: 'application/json', dialogTitle: 'Save backup' });
}

/** Lets the user pick a file and returns its text, or null if they cancel. */
export async function pickTextFile(): Promise<string | null> {
  const result = await DocumentPicker.getDocumentAsync({ type: 'application/json', copyToCacheDirectory: true });
  if (result.canceled) return null;
  const { uri } = result.assets[0];
  return Platform.OS === 'web' ? (await fetch(uri)).text() : new File(uri).text();
}

/** Picks a study document and keeps a copy inside the app. */
export async function pickDocument(): Promise<{ name: string; uri: string } | null> {
  const result = await DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true });
  if (result.canceled) return null;
  const { name, uri, size } = result.assets[0];
  if ((size ?? 0) > MAX_DOCUMENT_BYTES) throw new Error('Please pick a file smaller than 10 MB.');
  if (Platform.OS === 'web') return { name, uri };

  const copy = new File(Paths.document, `${Date.now()}-${name}`);
  new File(uri).copy(copy);
  return { name, uri: copy.uri };
}
