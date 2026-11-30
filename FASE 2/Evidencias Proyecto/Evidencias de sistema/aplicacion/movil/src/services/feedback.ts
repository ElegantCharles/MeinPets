import { API_CONFIG } from '../config/api';
import { request } from './http';
import { getSession } from './session';

export const CONTACT_TOPICS = ['Mascotas y carnet', 'Avisos y calendario', 'Mapa y lugares', 'Mi cuenta', 'Otra cosa'];

export type PlaceIssue = 'telefono' | 'cerrado' | 'categoria' | 'otra';

export const PLACE_ISSUES: { key: PlaceIssue; label: string }[] = [
  { key: 'telefono', label: 'El teléfono no es correcto' },
  { key: 'cerrado', label: 'Cerró para siempre' },
  { key: 'categoria', label: 'La categoría está mal' },
  { key: 'otra', label: 'Otra cosa' },
];

export const SURVEY_QUESTIONS = [
  'Fue fácil registrar a mi mascota',
  'Fue fácil registrar una dosis',
  'Entendí cuándo toca el próximo refuerzo',
  'Encontré rápido un lugar en el mapa',
  'Usaría MeinPets con mis mascotas',
];

const { FEEDBACK } = API_CONFIG.ENDPOINTS;

async function send(body: Record<string, unknown>, fallbackError: string): Promise<void> {
  const session = await getSession();
  await request(FEEDBACK, {
    method: 'POST',
    body,
    auth: false,
    token: session?.token,
    fallbackError,
  });
}

export function sendContact(tema: string, mensaje: string, correo: string): Promise<void> {
  return send(
    { tipo: 'contacto', tema, mensaje, correo_respuesta: correo },
    'No se pudo enviar tu mensaje. Intenta de nuevo.'
  );
}

export function reportPlace(placeId: number, tema: PlaceIssue, mensaje: string): Promise<void> {
  return send(
    { tipo: 'reporte_lugar', establecimiento_id: placeId, tema, mensaje },
    'No se pudo enviar el reporte. Intenta de nuevo.'
  );
}

export function sendSurvey(respuestas: number[], mensaje: string): Promise<void> {
  return send({ tipo: 'encuesta', respuestas, mensaje }, 'No se pudieron enviar tus respuestas. Intenta de nuevo.');
}

export interface PlaceSuggestion {
  nombre: string;
  categoria: string;
  comuna: string;
  direccion: string;
  telefono: string;
}

export function suggestPlace(suggestion: PlaceSuggestion): Promise<void> {
  return send({ tipo: 'sugerencia_lugar', ...suggestion }, 'No se pudo enviar la sugerencia. Intenta de nuevo.');
}
