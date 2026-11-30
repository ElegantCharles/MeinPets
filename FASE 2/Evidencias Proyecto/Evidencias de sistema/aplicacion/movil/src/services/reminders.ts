import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { parseIso } from '../theme';
import { getSession } from './session';
import { readJson, writeJson } from './storage';
import { CalendarEventItem, fetchCalendar } from './treatments';

export const remindersSupported = Platform.OS !== 'web';

export const DAYS_BEFORE_OPTIONS = [1, 3, 7];
export const HOUR_OPTIONS = [9, 13, 19];

export interface ReminderSettings {
  enabled: boolean;
  daysBefore: number;
  hour: number;
}

export type ReminderPermission = 'granted' | 'undetermined' | 'denied';

const SETTINGS_KEY = 'avisos';
const CHANNEL_ID = 'refuerzos';
const MAX_SCHEDULED = 60;

export const DEFAULT_REMINDER_SETTINGS: ReminderSettings = { enabled: true, daysBefore: 3, hour: 9 };

if (remindersSupported) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
}

export function hourLabel(hour: number): string {
  if (hour < 12) return `${hour}:00 de la mañana`;
  if (hour < 19) return `${hour}:00 de la tarde`;
  return `${hour}:00 de la noche`;
}

export function settingsSummary(settings: ReminderSettings): string {
  if (!settings.enabled) return 'Apagados';
  const days = settings.daysBefore === 1 ? '1 día antes' : `${settings.daysBefore} días antes`;
  return `${days}, a las ${settings.hour}:00`;
}

export async function getReminderSettings(): Promise<ReminderSettings> {
  const stored = await readJson<Partial<ReminderSettings>>(SETTINGS_KEY, {});
  return { ...DEFAULT_REMINDER_SETTINGS, ...stored };
}

export async function saveReminderSettings(settings: ReminderSettings): Promise<void> {
  await writeJson(SETTINGS_KEY, settings);
  await syncReminders();
}

export async function getReminderPermission(): Promise<ReminderPermission> {
  if (!remindersSupported) return 'denied';
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return 'granted';
  return current.canAskAgain ? 'undetermined' : 'denied';
}

export async function requestReminderPermission(): Promise<ReminderPermission> {
  if (!remindersSupported) return 'denied';
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: 'Refuerzos de tus mascotas',
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }
  const response = await Notifications.requestPermissionsAsync();
  if (response.granted) {
    await syncReminders();
    return 'granted';
  }
  return response.canAskAgain ? 'undetermined' : 'denied';
}

function reminderMoment(boosterIso: string, settings: ReminderSettings): Date | null {
  const day = parseIso(boosterIso.slice(0, 10));
  if (!day) return null;
  return new Date(day.getFullYear(), day.getMonth(), day.getDate() - settings.daysBefore, settings.hour, 0);
}

function reminderText(item: CalendarEventItem, settings: ReminderSettings): { title: string; body: string } {
  const when = settings.daysBefore === 1 ? 'mañana' : `en ${settings.daysBefore} días`;
  return {
    title: `${item.mascota_nombre}: refuerzo ${when}`,
    body: `${item.tratamiento_nombre}. Agenda la hora con tu veterinaria.`,
  };
}

export async function syncReminders(): Promise<number> {
  if (!remindersSupported) return 0;
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
    const settings = await getReminderSettings();
    const permission = await Notifications.getPermissionsAsync();
    if (!settings.enabled || !permission.granted || !(await getSession())) return 0;

    const now = Date.now();
    const items = (await fetchCalendar())
      .map((item) => ({ item, at: reminderMoment(item.fecha_proximo_refuerzo, settings) }))
      .filter((entry): entry is { item: CalendarEventItem; at: Date } => entry.at !== null && entry.at.getTime() > now)
      .sort((a, b) => a.at.getTime() - b.at.getTime())
      .slice(0, MAX_SCHEDULED);

    for (const { item, at } of items) {
      await Notifications.scheduleNotificationAsync({
        content: { ...reminderText(item, settings), data: { petId: item.mascota_id } },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: at, channelId: CHANNEL_ID },
      });
    }
    return items.length;
  } catch {
    return 0;
  }
}

export function onReminderOpened(handler: (petId: number) => void): () => void {
  if (!remindersSupported) return () => undefined;
  const subscription = Notifications.addNotificationResponseReceivedListener((response) => {
    const petId = Number(response.notification.request.content.data?.petId);
    if (Number.isInteger(petId) && petId > 0) handler(petId);
  });
  return () => subscription.remove();
}

export async function clearReminders(): Promise<void> {
  if (!remindersSupported) return;
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
  } catch {
    return;
  }
}
