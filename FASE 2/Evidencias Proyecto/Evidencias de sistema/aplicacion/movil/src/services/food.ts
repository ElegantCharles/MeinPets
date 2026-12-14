import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { addDaysIso, daysFromToday, parseIso, todayIso } from '../theme';
import { readJson, writeJson } from './storage';

export const foodSupported = Platform.OS !== 'web';

export const FOOD_CHANNEL_ID = 'compra-comida';
export const FOOD_DAYS_OPTIONS = [15, 20, 30, 45];
export const FOOD_DEFAULT_DAYS = 30;
export const FOOD_MIN_DAYS = 3;
export const FOOD_MAX_DAYS = 120;
export const FOOD_HOUR = 10;
export const FOOD_WARNING_DAYS = 3;

export interface FoodPlan {
  everyDays: number;
  lastIso: string;
}

function storageKey(petId: number): string {
  return `comida_${petId}`;
}

export function parseDays(raw: string): number | null {
  const value = Number(raw.trim());
  if (!Number.isInteger(value) || value < FOOD_MIN_DAYS || value > FOOD_MAX_DAYS) return null;
  return value;
}

export function daysLabel(days: number): string {
  return days === 1 ? 'Cada día' : `Cada ${days} días`;
}

export function nextPurchaseIso(plan: FoodPlan): string {
  return addDaysIso(plan.lastIso, plan.everyDays);
}

export function warningIso(plan: FoodPlan): string {
  return addDaysIso(nextPurchaseIso(plan), -FOOD_WARNING_DAYS);
}

export function daysLeft(plan: FoodPlan): number | null {
  return daysFromToday(nextPurchaseIso(plan));
}

function normalize(stored: Partial<FoodPlan> | null): FoodPlan | null {
  if (!stored) return null;
  const everyDays = Number(stored.everyDays);
  const lastIso = typeof stored.lastIso === 'string' ? stored.lastIso : '';
  if (!Number.isInteger(everyDays) || everyDays < FOOD_MIN_DAYS || everyDays > FOOD_MAX_DAYS) return null;
  if (!parseIso(lastIso)) return null;
  return { everyDays, lastIso };
}

export async function getFoodPlan(petId: number): Promise<FoodPlan | null> {
  return normalize(await readJson<Partial<FoodPlan> | null>(storageKey(petId), null));
}

export async function setFoodPlan(petId: number, plan: FoodPlan | null): Promise<void> {
  await writeJson(storageKey(petId), plan);
}

async function cancelFoodFor(petId: number): Promise<void> {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  for (const item of scheduled) {
    const data = item.content.data as { kind?: string; petId?: number } | undefined;
    if (data?.kind === 'food' && data.petId === petId) {
      await Notifications.cancelScheduledNotificationAsync(item.identifier);
    }
  }
}

export async function syncFood(petId: number, petName: string): Promise<string | null> {
  if (!foodSupported) return null;
  try {
    await cancelFoodFor(petId);
    const permission = await Notifications.getPermissionsAsync();
    if (!permission.granted) return null;

    const plan = await getFoodPlan(petId);
    if (!plan) return null;

    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(FOOD_CHANNEL_ID, {
        name: 'Compra de comida',
        importance: Notifications.AndroidImportance.DEFAULT,
      });
    }

    const aviso = warningIso(plan);
    const at = new Date(`${aviso}T00:00:00`);
    at.setHours(FOOD_HOUR, 0, 0, 0);
    if (at.getTime() <= Date.now()) return null;

    await Notifications.scheduleNotificationAsync({
      content: {
        title: `Comida de ${petName}`,
        body: 'Se está acabando. Toca para ver tiendas cerca de ti.',
        data: { kind: 'food', petId },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: at,
        channelId: FOOD_CHANNEL_ID,
      },
    });
    return aviso;
  } catch {
    return null;
  }
}

export async function markFoodBought(petId: number, petName: string): Promise<FoodPlan | null> {
  const plan = (await getFoodPlan(petId)) ?? { everyDays: FOOD_DEFAULT_DAYS, lastIso: todayIso() };
  const next: FoodPlan = { everyDays: plan.everyDays, lastIso: todayIso() };
  await setFoodPlan(petId, next);
  await syncFood(petId, petName);
  return next;
}
