import { readJson, writeJson } from './storage';
import { CalendarEventItem, fetchCalendar } from './treatments';

const READ_KEY = 'avisos_leidos';
const SOON_DAYS = 7;
const MAX_READ = 300;

export interface InboxItem {
  id: string;
  petId: number;
  title: string;
  detail: string;
  date: string;
  overdue: boolean;
  read: boolean;
}

function toItem(ev: CalendarEventItem, read: Set<string>): InboxItem {
  const id = `${ev.id}:${ev.fecha_proximo_refuerzo.slice(0, 10)}`;
  const overdue = ev.estado === 'vencido';
  const days = ev.dias_restantes;
  return {
    id,
    petId: ev.mascota_id,
    title: overdue
      ? `${ev.mascota_nombre} tiene un refuerzo vencido`
      : days === 0
        ? `Hoy toca el refuerzo de ${ev.mascota_nombre}`
        : `Refuerzo de ${ev.mascota_nombre} en ${days} ${days === 1 ? 'día' : 'días'}`,
    detail: ev.tratamiento_nombre,
    date: ev.fecha_proximo_refuerzo.slice(0, 10),
    overdue,
    read: read.has(id),
  };
}

export async function loadInbox(events?: CalendarEventItem[]): Promise<InboxItem[]> {
  const list = events ?? (await fetchCalendar());
  const read = new Set(await readJson<string[]>(READ_KEY, []));
  return list
    .filter((ev) => ev.estado === 'vencido' || (ev.estado === 'proximo' && ev.dias_restantes <= SOON_DAYS))
    .map((ev) => toItem(ev, read))
    .sort((a, b) => (a.overdue !== b.overdue ? (a.overdue ? -1 : 1) : a.date < b.date ? -1 : 1));
}

export async function markRead(ids: string[]): Promise<void> {
  const read = await readJson<string[]>(READ_KEY, []);
  const next = Array.from(new Set([...ids, ...read])).slice(0, MAX_READ);
  await writeJson(READ_KEY, next);
}
