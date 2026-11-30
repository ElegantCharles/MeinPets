import { API_CONFIG } from '../config/api';
import { request } from './http';

export interface Breed {
  id: number;
  especie_id: number;
  nombre: string;
}

export interface Species {
  id: number;
  nombre: string;
  razas: Breed[];
}

export interface PetTutor {
  id: number;
  nombre_completo: string;
  email: string;
  es_tutor_principal: boolean;
}

export interface Pet {
  id: number;
  nombre: string;
  especie_id: number;
  especie_nombre: string;
  raza_id: number | null;
  raza_nombre: string | null;
  fecha_nacimiento: string;
  sexo: 'macho' | 'hembra';
  esterilizado: boolean;
  numero_chip: string | null;
  foto_url: string | null;
  es_tutor_principal: boolean;
  archivada_en?: string | null;
  peso_kg?: number | null;
  peso_fecha?: string | null;
  tutores?: PetTutor[];
}

export interface PetWeight {
  id: number;
  peso_kg: number;
  fecha: string;
}

export interface PetInvitation {
  id: number;
  email: string;
  expira_en: string;
  created_at: string;
}

export interface ReceivedInvitation {
  id: number;
  expira_en: string;
  mascota_id: number;
  mascota_nombre: string;
  especie_nombre: string;
  raza_nombre: string | null;
  invita_nombre: string;
}

export function formatKg(kg: number | null | undefined): string {
  if (kg === null || kg === undefined) return '';
  return `${Number(kg).toLocaleString('es-CL', { maximumFractionDigits: 2 })} kg`;
}

export function parseKg(raw: string): number | null {
  const value = Number(raw.trim().replace(',', '.'));
  return Number.isFinite(value) && value > 0 && value < 200 ? Math.round(value * 100) / 100 : null;
}

export interface PetFormPayload {
  nombre: string;
  especie_id: number;
  raza_id: number | null;
  fecha_nacimiento: string;
  sexo: 'macho' | 'hembra';
  esterilizado: boolean;
  numero_chip?: string | null;
  foto_url?: string | null;
}

const { SPECIES, PETS } = API_CONFIG.ENDPOINTS;

export function formatPetAge(fechaNacimiento: string): string {
  const parts = fechaNacimiento.split('-').map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) {
    return fechaNacimiento;
  }

  const [birthYear, birthMonth, birthDay] = parts;
  const now = new Date();
  let years = now.getFullYear() - birthYear;
  let months = now.getMonth() + 1 - birthMonth;

  if (now.getDate() < birthDay) {
    months -= 1;
  }

  if (months < 0) {
    years -= 1;
    months += 12;
  }

  if (years < 0) {
    return 'Recién nacido';
  }

  if (years === 0 && months <= 0) {
    return 'Menos de 1 mes';
  }

  if (years === 0) {
    return months === 1 ? '1 mes' : `${months} meses`;
  }

  const yearLabel = years === 1 ? '1 año' : `${years} años`;
  if (months === 0) {
    return yearLabel;
  }

  const monthLabel = months === 1 ? '1 mes' : `${months} meses`;
  return `${yearLabel} y ${monthLabel}`;
}

export async function fetchSpeciesCatalog(): Promise<Species[]> {
  const { species } = await request<{ species?: Species[] }>(SPECIES.LIST, {
    auth: false,
    fallbackError: 'No se pudo cargar el catálogo de especies',
  });
  return species ?? [];
}

export async function fetchPets(): Promise<Pet[]> {
  const { pets } = await request<{ pets?: Pet[] }>(PETS.LIST, {
    fallbackError: 'No se pudo obtener el listado de mascotas',
  });
  return pets ?? [];
}

export async function fetchPetById(id: number): Promise<Pet> {
  const { pet } = await request<{ pet: Pet }>(PETS.DETAIL(id), {
    fallbackError: 'No se pudo cargar la ficha de la mascota',
  });
  return pet;
}

export async function createPet(payload: PetFormPayload): Promise<Pet> {
  const { pet } = await request<{ pet: Pet }>(PETS.LIST, {
    method: 'POST',
    body: payload,
    fallbackError: 'No se pudo registrar la mascota',
  });
  return pet;
}

export async function updatePet(id: number, payload: PetFormPayload): Promise<Pet> {
  const { pet } = await request<{ pet: Pet }>(PETS.DETAIL(id), {
    method: 'PUT',
    body: payload,
    fallbackError: 'No se pudo actualizar la mascota',
  });
  return pet;
}

export async function deletePet(id: number): Promise<void> {
  await request(PETS.DETAIL(id), {
    method: 'DELETE',
    fallbackError: 'No se pudo eliminar la mascota',
  });
}

export async function addPetTutor(id: number, email: string): Promise<Pet> {
  const { pet } = await request<{ pet: Pet }>(PETS.TUTORS(id), {
    method: 'POST',
    body: { email },
    fallbackError: 'No se pudo asociar al cotutor',
  });
  return pet;
}

export async function removePetTutor(id: number, userId: number): Promise<Pet | null> {
  const { pet } = await request<{ pet?: Pet }>(PETS.TUTOR(id, userId), {
    method: 'DELETE',
    fallbackError: 'No se pudo quitar a esa persona. Intenta de nuevo.',
  });
  return pet ?? null;
}

export async function archivePet(id: number, archivada: boolean): Promise<Pet> {
  const { pet } = await request<{ pet: Pet }>(PETS.ARCHIVE(id), {
    method: 'PUT',
    body: { archivada },
    fallbackError: 'No se pudo guardar el cambio. Intenta de nuevo.',
  });
  return pet;
}

export async function fetchWeights(id: number): Promise<PetWeight[]> {
  const { weights } = await request<{ weights: PetWeight[] }>(PETS.WEIGHTS(id), {
    fallbackError: 'No se pudo cargar el historial de peso.',
  });
  return weights ?? [];
}

export async function addWeight(id: number, pesoKg: number, fecha: string): Promise<PetWeight> {
  const { weight } = await request<{ weight: PetWeight }>(PETS.WEIGHTS(id), {
    method: 'POST',
    body: { peso_kg: pesoKg, fecha },
    fallbackError: 'No se pudo guardar el peso. Intenta de nuevo.',
  });
  return weight;
}

export async function deleteWeight(id: number, weightId: number): Promise<void> {
  await request(PETS.WEIGHT(id, weightId), {
    method: 'DELETE',
    fallbackError: 'No se pudo borrar el registro. Intenta de nuevo.',
  });
}

export async function fetchPetInvitations(id: number): Promise<PetInvitation[]> {
  const { invitations } = await request<{ invitations: PetInvitation[] }>(PETS.INVITATIONS(id), {
    fallbackError: 'No se pudieron cargar las invitaciones.',
  });
  return invitations ?? [];
}

export async function invitePerson(id: number, email: string): Promise<{ invitation: PetInvitation; mailSent: boolean }> {
  const { invitation, mail_enviado } = await request<{ invitation: PetInvitation; mail_enviado: boolean }>(
    PETS.INVITATIONS(id),
    { method: 'POST', body: { email }, fallbackError: 'No se pudo enviar la invitación. Intenta de nuevo.' }
  );
  return { invitation, mailSent: mail_enviado };
}

export async function cancelInvitation(id: number, invitationId: number): Promise<void> {
  await request(PETS.INVITATION(id, invitationId), {
    method: 'DELETE',
    fallbackError: 'No se pudo cancelar la invitación.',
  });
}

export async function fetchReceivedInvitations(): Promise<ReceivedInvitation[]> {
  const { invitations } = await request<{ invitations: ReceivedInvitation[] }>(API_CONFIG.ENDPOINTS.INVITATIONS.LIST, {
    fallbackError: 'No se pudieron cargar tus invitaciones.',
  });
  return invitations ?? [];
}

export async function answerInvitation(invitationId: number, accept: boolean): Promise<number | null> {
  const path = accept
    ? API_CONFIG.ENDPOINTS.INVITATIONS.ACCEPT(invitationId)
    : API_CONFIG.ENDPOINTS.INVITATIONS.REJECT(invitationId);
  const result = await request<{ mascota_id?: number }>(path, {
    method: 'POST',
    fallbackError: 'No se pudo responder la invitación. Intenta de nuevo.',
  });
  return result?.mascota_id ?? null;
}
