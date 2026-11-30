import { useEffect, useState } from 'react';
import type { TabParamList } from '../navigation/types';
import { readJson, writeJson } from './storage';

export interface TourStep {
  tab: keyof TabParamList;
  text: string;
}

export const TOUR_STEPS: TourStep[] = [
  { tab: 'Pets', text: 'Aquí están tus mascotas. Toca una para ver su próximo refuerzo y su carnet de salud.' },
  { tab: 'Pets', text: 'En la ficha, «Registrar dosis» anota una vacuna o desparasitación en un minuto.' },
  { tab: 'Calendar', text: 'Todos los refuerzos de tus mascotas, por mes o en lista.' },
  { tab: 'Map', text: 'Filtra por tipo de lugar. Con «Cómo llegar» se abre la ruta.' },
  { tab: 'Account', text: 'Aquí ajustas tus avisos, tus permisos y repites este recorrido.' },
];

let current: number | null = null;
const listeners = new Set<(step: number | null) => void>();

function emit() {
  listeners.forEach((listener) => listener(current));
}

export function startTour() {
  current = 0;
  emit();
}

export function nextTourStep(): TourStep | null {
  if (current === null) return null;
  current = current + 1 < TOUR_STEPS.length ? current + 1 : null;
  if (current === null) writeJson('recorrido_visto', true);
  emit();
  return current === null ? null : TOUR_STEPS[current];
}

export function endTour() {
  current = null;
  writeJson('recorrido_visto', true);
  emit();
}

export function useTourStep(): number | null {
  const [step, setStep] = useState<number | null>(current);
  useEffect(() => {
    listeners.add(setStep);
    setStep(current);
    return () => {
      listeners.delete(setStep);
    };
  }, []);
  return step;
}

export const hasSeenTour = () => readJson<boolean>('recorrido_visto', false);

export const markVisited = (place: 'mapa' | 'calendario') => writeJson(`${place}_visto`, true);
export const wasVisited = (place: 'mapa' | 'calendario') => readJson<boolean>(`${place}_visto`, false);
export const isFirstStepsClosed = () => readJson<boolean>('primeros_pasos_cerrado', false);
export const closeFirstSteps = () => writeJson('primeros_pasos_cerrado', true);
