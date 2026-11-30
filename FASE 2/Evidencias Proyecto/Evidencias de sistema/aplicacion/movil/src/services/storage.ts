import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

const PREFIX = 'meinpets_';
const isWeb = Platform.OS === 'web';

function webStorage(): Storage | null {
  if (!isWeb || typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export async function readJson<T>(key: string, fallback: T): Promise<T> {
  try {
    const raw = isWeb ? webStorage()?.getItem(PREFIX + key) ?? null : await SecureStore.getItemAsync(PREFIX + key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export async function writeJson(key: string, value: unknown): Promise<void> {
  try {
    const raw = JSON.stringify(value);
    if (isWeb) webStorage()?.setItem(PREFIX + key, raw);
    else await SecureStore.setItemAsync(PREFIX + key, raw);
  } catch {
    return;
  }
}

export async function removeKey(key: string): Promise<void> {
  try {
    if (isWeb) webStorage()?.removeItem(PREFIX + key);
    else await SecureStore.deleteItemAsync(PREFIX + key);
  } catch {
    return;
  }
}
