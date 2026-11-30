import { addDaysIso, todayIso } from '../theme';
import type { Pet } from './pets';
import { readJson, writeJson } from './storage';
import type { PetTreatmentRecord } from './treatments';

const WELCOME_KEY = 'bienvenida_vista';
const START_KEY = 'como_empezar_visto';
const DEMO_KEY = 'modo_ejemplo';

export const DEMO_PET_ID = -1;

export const hasSeenWelcome = () => readJson<boolean>(WELCOME_KEY, false);
export const markWelcomeSeen = () => writeJson(WELCOME_KEY, true);

export const hasSeenHowToStart = () => readJson<boolean>(START_KEY, false);
export const markHowToStartSeen = () => writeJson(START_KEY, true);

export const isDemoMode = () => readJson<boolean>(DEMO_KEY, false);
export const setDemoMode = (on: boolean) => writeJson(DEMO_KEY, on);

export function demoPet(): Pet {
  return {
    id: DEMO_PET_ID,
    nombre: 'Rocky',
    especie_id: 1,
    especie_nombre: 'Perro',
    raza_id: null,
    raza_nombre: 'Quiltro',
    fecha_nacimiento: addDaysIso(todayIso(), -4 * 365 - 30),
    sexo: 'macho',
    esterilizado: true,
    numero_chip: null,
    foto_url: null,
    es_tutor_principal: true,
    tutores: [],
  };
}

export function demoTreatments(): PetTreatmentRecord[] {
  const today = todayIso();
  const base = {
    mascota_id: DEMO_PET_ID,
    lote_producto: null,
    veterinaria_nombre: 'Veterinaria de ejemplo',
    notas: null,
    creado_en: today,
  };
  return [
    {
      ...base,
      id: -1,
      tratamiento_id: -1,
      tratamiento_nombre: 'Antirrábica',
      tratamiento_categoria: 'vacuna',
      intervalo_refuerzo_dias: 365,
      fecha_aplicacion: addDaysIso(today, -340),
      fecha_proximo_refuerzo: addDaysIso(today, 25),
    },
    {
      ...base,
      id: -2,
      tratamiento_id: -2,
      tratamiento_nombre: 'Desparasitación interna',
      tratamiento_categoria: 'desparasitacion_interna',
      intervalo_refuerzo_dias: 90,
      fecha_aplicacion: addDaysIso(today, -100),
      fecha_proximo_refuerzo: addDaysIso(today, -10),
    },
    {
      ...base,
      id: -3,
      tratamiento_id: -3,
      tratamiento_nombre: 'Pipeta antipulgas',
      tratamiento_categoria: 'desparasitacion_externa',
      intervalo_refuerzo_dias: 30,
      fecha_aplicacion: addDaysIso(today, -20),
      fecha_proximo_refuerzo: addDaysIso(today, 10),
    },
  ];
}
