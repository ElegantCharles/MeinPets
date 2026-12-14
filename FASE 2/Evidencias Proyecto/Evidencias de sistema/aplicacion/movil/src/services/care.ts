import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { readJson, writeJson } from './storage';

export const careSupported = Platform.OS !== 'web';

export const CARE_CHANNEL_ID = 'cuidados-diarios';

export type CareKind = 'agua' | 'paseo' | 'comida' | 'cepillado';

export interface CareRoutine {
  kind: CareKind;
  hours: number[];
}

export const CARE_HOUR_OPTIONS = [6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22];

export interface CareDefinition {
  kind: CareKind;
  title: string;
  why: string;
  options: number[];
  suggested: number;
  suggestion: string;
  text: (petName: string) => { title: string; body: string };
}

export const CARE_DEFINITIONS: CareDefinition[] = [
  {
    kind: 'agua',
    title: 'Agua fresca',
    why: 'Cambiar el agua y lavar el bebedero.',
    options: [1, 2, 3],
    suggested: 2,
    suggestion: 'Lo habitual son 2 veces al día, y 3 en verano.',
    text: (petName) => ({
      title: `Agua para ${petName}`,
      body: 'Cambia el agua y enjuaga el bebedero.',
    }),
  },
  {
    kind: 'paseo',
    title: 'Paseo',
    why: 'Salir a caminar y hacer sus cosas.',
    options: [1, 2, 3, 4],
    suggested: 2,
    suggestion: 'Para un perro adulto se sugieren 2 paseos al día; un cachorro necesita más seguido.',
    text: (petName) => ({
      title: `Paseo de ${petName}`,
      body: 'Un rato de caminata y olfateo.',
    }),
  },
  {
    kind: 'comida',
    title: 'Comida',
    why: 'Servir su ración.',
    options: [1, 2, 3],
    suggested: 2,
    suggestion: 'Lo habitual son 2 raciones al día. La cantidad la indica tu veterinario.',
    text: (petName) => ({
      title: `Comida de ${petName}`,
      body: 'Sirve su ración del día.',
    }),
  },
  {
    kind: 'cepillado',
    title: 'Cepillado',
    why: 'Cepillar el pelo y revisar la piel.',
    options: [1, 2],
    suggested: 1,
    suggestion: 'Con una vez al día basta; aprovecha de mirarle la piel y las orejas.',
    text: (petName) => ({
      title: `Cepillado de ${petName}`,
      body: 'Cepíllala y revisa su piel y orejas.',
    }),
  },
];

export function careDefinition(kind: CareKind): CareDefinition {
  return CARE_DEFINITIONS.find((item) => item.kind === kind) ?? CARE_DEFINITIONS[0];
}

export function timesLabel(times: number): string {
  return times === 1 ? '1 vez al día' : `${times} veces al día`;
}

export function careHours(times: number): number[] {
  const first = 8;
  const last = 20;
  if (times <= 1) return [first];
  const step = (last - first) / (times - 1);
  return Array.from({ length: times }, (_, index) => Math.round(first + step * index));
}

function storageKey(petId: number): string {
  return `cuidados_${petId}`;
}

type StoredCare = Partial<Record<CareKind, number | number[]>>;

export function normalizeHours(value: number | number[] | undefined): number[] {
  if (Array.isArray(value)) {
    const limpio = value.filter((hour) => Number.isInteger(hour) && hour >= 0 && hour <= 23);
    return Array.from(new Set(limpio)).sort((a, b) => a - b);
  }
  const times = Number(value);
  return times > 0 ? careHours(times) : [];
}

export async function getCareRoutines(petId: number): Promise<CareRoutine[]> {
  const stored = await readJson<StoredCare>(storageKey(petId), {});
  return CARE_DEFINITIONS.map((item) => ({ kind: item.kind, hours: normalizeHours(stored[item.kind]) })).filter(
    (item) => item.hours.length > 0
  );
}

export async function setCareRoutine(petId: number, kind: CareKind, hours: number[]): Promise<void> {
  const stored = await readJson<StoredCare>(storageKey(petId), {});
  const next: StoredCare = { ...stored };
  const limpio = normalizeHours(hours);
  if (limpio.length > 0) next[kind] = limpio;
  else delete next[kind];
  await writeJson(storageKey(petId), next);
}

export async function clearCareRoutines(petId: number): Promise<void> {
  await writeJson(storageKey(petId), {});
}

async function cancelCareFor(petId: number): Promise<void> {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  for (const item of scheduled) {
    const data = item.content.data as { kind?: string; petId?: number } | undefined;
    if (data?.kind === 'care' && data.petId === petId) {
      await Notifications.cancelScheduledNotificationAsync(item.identifier);
    }
  }
}

export async function syncCare(petId: number, petName: string): Promise<number> {
  if (!careSupported) return 0;
  try {
    await cancelCareFor(petId);
    const permission = await Notifications.getPermissionsAsync();
    if (!permission.granted) return 0;

    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(CARE_CHANNEL_ID, {
        name: 'Cuidados diarios',
        importance: Notifications.AndroidImportance.DEFAULT,
      });
    }

    const routines = await getCareRoutines(petId);
    let count = 0;
    for (const routine of routines) {
      const definition = careDefinition(routine.kind);
      for (const hour of routine.hours) {
        await Notifications.scheduleNotificationAsync({
          content: { ...definition.text(petName), data: { kind: 'care', petId } },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DAILY,
            hour,
            minute: 0,
            channelId: CARE_CHANNEL_ID,
          },
        });
        count += 1;
      }
    }
    return count;
  } catch {
    return 0;
  }
}

export async function hasAnyCare(petIds: number[]): Promise<boolean> {
  for (const petId of petIds) {
    if ((await getCareRoutines(petId)).length > 0) return true;
  }
  return false;
}
