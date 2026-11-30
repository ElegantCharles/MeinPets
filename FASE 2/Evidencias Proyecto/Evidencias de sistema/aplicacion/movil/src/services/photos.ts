import { useCallback, useEffect, useState } from 'react';
import { Platform } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system/legacy';
import { readJson, removeKey, writeJson } from './storage';

export type PhotoSource = 'camera' | 'library';
export type PhotoKind = 'mascota' | 'adjunto';

export type PickResult = { status: 'ok'; uri: string } | { status: 'cancelled' } | { status: 'denied'; canAskAgain: boolean };

const isWeb = Platform.OS === 'web';
const listeners = new Set<() => void>();

const keyFor = (kind: PhotoKind, id: number) => `foto_${kind}_${id}`;

async function ensurePermission(source: PhotoSource): Promise<{ granted: boolean; canAskAgain: boolean }> {
  if (isWeb) return { granted: true, canAskAgain: true };
  const current =
    source === 'camera'
      ? await ImagePicker.getCameraPermissionsAsync()
      : await ImagePicker.getMediaLibraryPermissionsAsync();
  if (current.granted || !current.canAskAgain) return current;
  return source === 'camera'
    ? ImagePicker.requestCameraPermissionsAsync()
    : ImagePicker.requestMediaLibraryPermissionsAsync();
}

async function persist(kind: PhotoKind, id: number, uri: string): Promise<string> {
  if (isWeb || !FileSystem.documentDirectory) return uri;
  const target = `${FileSystem.documentDirectory}${kind}-${id}-${Date.now()}.jpg`;
  await FileSystem.copyAsync({ from: uri, to: target });
  return target;
}

export async function pickPhoto(kind: PhotoKind, id: number, source: PhotoSource): Promise<PickResult> {
  const permission = await ensurePermission(source);
  if (!permission.granted) return { status: 'denied', canAskAgain: permission.canAskAgain };

  const options: ImagePicker.ImagePickerOptions = {
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect: kind === 'mascota' ? [1, 1] : [3, 4],
    quality: isWeb ? 0.4 : 0.7,
  };
  const result =
    source === 'camera' ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
  if (result.canceled || !result.assets?.[0]?.uri) return { status: 'cancelled' };

  const previous = await readJson<string | null>(keyFor(kind, id), null);
  const uri = await persist(kind, id, result.assets[0].uri);
  await writeJson(keyFor(kind, id), uri);
  if (previous && previous !== uri && !isWeb) {
    FileSystem.deleteAsync(previous, { idempotent: true }).catch(() => undefined);
  }
  listeners.forEach((listener) => listener());
  return { status: 'ok', uri };
}

export async function removePhoto(kind: PhotoKind, id: number): Promise<void> {
  const previous = await readJson<string | null>(keyFor(kind, id), null);
  await removeKey(keyFor(kind, id));
  if (previous && !isWeb) {
    FileSystem.deleteAsync(previous, { idempotent: true }).catch(() => undefined);
  }
  listeners.forEach((listener) => listener());
}

export function getPhoto(kind: PhotoKind, id: number): Promise<string | null> {
  return readJson<string | null>(keyFor(kind, id), null);
}

export function usePhoto(kind: PhotoKind, id: number | null | undefined): string | null {
  const [uri, setUri] = useState<string | null>(null);
  const load = useCallback(() => {
    if (id === null || id === undefined || id < 0) {
      setUri(null);
      return;
    }
    getPhoto(kind, id).then(setUri);
  }, [kind, id]);

  useEffect(() => {
    load();
    listeners.add(load);
    return () => {
      listeners.delete(load);
    };
  }, [load]);

  return uri;
}
