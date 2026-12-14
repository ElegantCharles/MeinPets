import { API_CONFIG } from '../config/api';
import { request } from './http';

export interface PetNote {
  id: number;
  fecha: string;
  lugar: string | null;
  motivo: string | null;
  indicaciones: string;
}

export interface PetNotePayload {
  fecha: string;
  lugar: string | null;
  motivo: string | null;
  indicaciones: string;
}

const { PETS } = API_CONFIG.ENDPOINTS;

export const NOTE_MAX_LENGTH = 2000;

export function noteTitle(note: PetNote): string {
  return note.motivo?.trim() || 'Consulta';
}

export function notePlace(note: PetNote): string | null {
  return note.lugar?.trim() || null;
}

export function cleanNotePayload(payload: PetNotePayload): PetNotePayload {
  return {
    fecha: payload.fecha.trim(),
    lugar: payload.lugar?.trim() || null,
    motivo: payload.motivo?.trim() || null,
    indicaciones: payload.indicaciones.trim(),
  };
}

export function sortNotes(notes: PetNote[]): PetNote[] {
  return [...notes].sort((a, b) => (a.fecha === b.fecha ? b.id - a.id : a.fecha < b.fecha ? 1 : -1));
}

export async function fetchNotes(petId: number): Promise<PetNote[]> {
  const { notes } = await request<{ notes: PetNote[] }>(PETS.NOTES(petId), {
    fallbackError: 'No se pudieron cargar las notas de las consultas.',
  });
  return sortNotes(notes ?? []);
}

export async function addNote(petId: number, payload: PetNotePayload): Promise<PetNote> {
  const { note } = await request<{ note: PetNote }>(PETS.NOTES(petId), {
    method: 'POST',
    body: cleanNotePayload(payload),
    fallbackError: 'No se pudo guardar la nota. Intenta de nuevo.',
  });
  return note;
}

export async function updateNote(petId: number, noteId: number, payload: PetNotePayload): Promise<PetNote> {
  const { note } = await request<{ note: PetNote }>(PETS.NOTE(petId, noteId), {
    method: 'PUT',
    body: cleanNotePayload(payload),
    fallbackError: 'No se pudo guardar el cambio. Intenta de nuevo.',
  });
  return note;
}

export async function deleteNote(petId: number, noteId: number): Promise<void> {
  await request(PETS.NOTE(petId, noteId), {
    method: 'DELETE',
    fallbackError: 'No se pudo borrar la nota. Intenta de nuevo.',
  });
}
