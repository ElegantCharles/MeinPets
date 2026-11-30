import { useCallback, useEffect, useState } from 'react';
import { readJson, writeJson } from './storage';

const KEY = 'lugares_guardados';
const listeners = new Set<(ids: number[]) => void>();
let cache: number[] | null = null;

async function load(): Promise<number[]> {
  if (cache) return cache;
  const stored = await readJson<number[]>(KEY, []);
  cache = Array.isArray(stored) ? stored.filter((id) => Number.isInteger(id)) : [];
  return cache;
}

export async function toggleSavedPlace(id: number): Promise<boolean> {
  const current = await load();
  const saved = !current.includes(id);
  cache = saved ? [id, ...current] : current.filter((item) => item !== id);
  await writeJson(KEY, cache);
  listeners.forEach((listener) => listener(cache ?? []));
  return saved;
}

export function useSavedPlaces(): { saved: number[]; toggle: (id: number) => Promise<boolean> } {
  const [saved, setSaved] = useState<number[]>(cache ?? []);

  useEffect(() => {
    let active = true;
    load().then((ids) => active && setSaved(ids));
    listeners.add(setSaved);
    return () => {
      active = false;
      listeners.delete(setSaved);
    };
  }, []);

  const toggle = useCallback((id: number) => toggleSavedPlace(id), []);
  return { saved, toggle };
}
