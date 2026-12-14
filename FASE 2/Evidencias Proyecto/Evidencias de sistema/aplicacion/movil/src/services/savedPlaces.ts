import { useCallback, useEffect, useState } from 'react';
import { request } from './http';
import { peekSession } from './session';
import { readJson, writeJson } from './storage';

const PREFIX = 'lugares_guardados';
const LEGACY_KEY = 'lugares_guardados';
const LOAD_ERROR = 'No pudimos traer tus lugares guardados.';
const SAVE_ERROR = 'No pudimos guardar el lugar. Intenta de nuevo.';
const listeners = new Set<(ids: number[]) => void>();
let cache: number[] | null = null;
let cacheOwner: number | null = null;

function ownerId(): number | null {
  return peekSession()?.user.id ?? null;
}

function keyFor(owner: number): string {
  return `${PREFIX}_${owner}`;
}

function onlyIds(value: unknown): number[] {
  return Array.isArray(value) ? value.filter((id) => Number.isInteger(id)) : [];
}

function publish(ids: number[]): void {
  cache = ids;
  listeners.forEach((listener) => listener(ids));
}

export function canSavePlaces(): boolean {
  return ownerId() !== null;
}

async function readLocal(owner: number): Promise<number[]> {
  const stored = onlyIds(await readJson<number[]>(keyFor(owner), []));
  if (stored.length > 0) return stored;

  const legacy = onlyIds(await readJson<number[]>(LEGACY_KEY, []));
  if (legacy.length > 0) {
    await writeJson(keyFor(owner), legacy);
    await writeJson(LEGACY_KEY, []);
  }
  return legacy;
}

async function pullFromServer(owner: number): Promise<number[] | null> {
  try {
    const { ids } = await request<{ ids: number[] }>('/map/saved', { fallbackError: LOAD_ERROR });
    const limpio = onlyIds(ids);
    await writeJson(keyFor(owner), limpio);
    return limpio;
  } catch {
    return null;
  }
}

async function load(): Promise<number[]> {
  const owner = ownerId();
  if (owner === null) {
    cache = [];
    cacheOwner = null;
    return cache;
  }
  if (cache && cacheOwner === owner) return cache;

  const local = await readLocal(owner);
  cache = local;
  cacheOwner = owner;

  const remote = await pullFromServer(owner);
  if (remote && (remote.length !== local.length || remote.some((id, index) => id !== local[index]))) {
    publish(remote);
  }
  return cache ?? [];
}

export async function refreshSavedPlaces(): Promise<void> {
  const owner = ownerId();
  if (owner === null) return;
  const remote = await pullFromServer(owner);
  if (remote) {
    cacheOwner = owner;
    publish(remote);
  }
}

export async function toggleSavedPlace(id: number): Promise<boolean> {
  const owner = ownerId();
  if (owner === null) return false;

  const before = await load();
  const saved = !before.includes(id);
  const after = saved ? [id, ...before] : before.filter((item) => item !== id);
  publish(after);
  await writeJson(keyFor(owner), after);

  try {
    await request<unknown>(`/map/saved/${id}`, {
      method: saved ? 'PUT' : 'DELETE',
      fallbackError: SAVE_ERROR,
    });
    return saved;
  } catch (error) {
    publish(before);
    await writeJson(keyFor(owner), before);
    throw error;
  }
}

export function forgetSavedPlacesCache(): void {
  cache = null;
  cacheOwner = null;
}

export function useSavedPlaces(): { saved: number[]; toggle: (id: number) => Promise<boolean> } {
  const [saved, setSaved] = useState<number[]>(cacheOwner === ownerId() ? cache ?? [] : []);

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
