import { Platform } from 'react-native';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { colors, formatDateLong, todayIso } from '../theme';
import { Pet, formatPetAge } from './pets';
import { PetTreatmentRecord } from './treatments';
import { PetNote, noteTitle, notePlace } from './notes';

const CATEGORY_LABEL: Record<string, string> = {
  vacuna: 'Vacuna',
  desparasitacion_interna: 'Desparasitación interna',
  desparasitacion_externa: 'Desparasitación externa',
};

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function carnetHtml(pet: Pet, records: PetTreatmentRecord[], notes: PetNote[] = []): string {
  const sorted = [...records].sort((a, b) => (a.fecha_aplicacion < b.fecha_aplicacion ? 1 : -1));
  const sex = pet.sexo === 'macho' ? 'macho' : 'hembra';
  const breed = pet.raza_nombre || `${pet.especie_nombre} mestizo`;
  const rows = sorted
    .map(
      (rec) => `<tr>
        <td><strong>${escapeHtml(rec.tratamiento_nombre)}</strong><br><span class="soft">${CATEGORY_LABEL[rec.tratamiento_categoria] ?? ''}</span></td>
        <td>${formatDateLong(rec.fecha_aplicacion)}</td>
        <td>${rec.fecha_proximo_refuerzo ? formatDateLong(rec.fecha_proximo_refuerzo) : '<span class="soft">Sin refuerzo</span>'}</td>
        <td>${escapeHtml(rec.veterinaria_nombre ?? '')}</td>
      </tr>`
    )
    .join('');

  const noteCards = [...notes]
    .sort((a, b) => (a.fecha === b.fecha ? b.id - a.id : a.fecha < b.fecha ? 1 : -1))
    .map(
      (note) => `<article class="nota">
        <div class="soft">${formatDateLong(note.fecha)}${notePlace(note) ? ` · ${escapeHtml(notePlace(note) ?? '')}` : ''}</div>
        <h3>${escapeHtml(noteTitle(note))}</h3>
        <p>${escapeHtml(note.indicaciones).replace(/\n/g, '<br>')}</p>
      </article>`
    )
    .join('');

  return `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8">
<style>
  body { font-family: -apple-system, Roboto, Helvetica, Arial, sans-serif; color: ${colors.ink}; margin: 32px; }
  header { border-bottom: 3px solid ${colors.teal}; padding-bottom: 12px; margin-bottom: 20px; }
  .brand { color: ${colors.teal}; font-weight: 700; font-size: 13px; letter-spacing: .5px; }
  h1 { font-size: 28px; margin: 6px 0 4px; }
  .soft { color: ${colors.inkSoft}; font-size: 12px; }
  table { width: 100%; border-collapse: collapse; font-size: 13px; }
  th { text-align: left; color: ${colors.inkLabel}; font-size: 12px; border-bottom: 1px solid ${colors.line}; padding: 8px 6px; }
  td { border-bottom: 1px solid ${colors.divider}; padding: 10px 6px; vertical-align: top; }
  footer { margin-top: 24px; font-size: 11px; color: ${colors.inkSoft}; }
  h2 { font-size: 16px; margin: 26px 0 10px; }
  .nota { border-left: 3px solid ${colors.teal}; padding: 2px 0 2px 12px; margin-bottom: 14px; }
  .nota h3 { font-size: 13px; margin: 2px 0 4px; }
  .nota p { font-size: 13px; margin: 0; white-space: pre-line; }
</style></head><body>
<header>
  <div class="brand">MeinPets · Carnet de salud</div>
  <h1>${escapeHtml(pet.nombre)}</h1>
  <div class="soft">${escapeHtml(pet.especie_nombre)} · ${escapeHtml(breed)} · ${sex} · ${formatPetAge(pet.fecha_nacimiento)} · nació el ${formatDateLong(pet.fecha_nacimiento)}</div>
  ${pet.numero_chip ? `<div class="soft">Microchip ${escapeHtml(pet.numero_chip)}</div>` : ''}
</header>
${
  sorted.length
    ? `<table><thead><tr><th>Tratamiento</th><th>Aplicada</th><th>Próximo refuerzo</th><th>Clínica</th></tr></thead><tbody>${rows}</tbody></table>`
    : '<p class="soft">Aún no hay dosis registradas.</p>'
}
${
  noteCards
    ? `<h2>Indicaciones del veterinario</h2>${noteCards}`
    : ''
}
<footer>Generado el ${formatDateLong(todayIso())}. Registro del dueño, no es un certificado veterinario. Las indicaciones las anotó el dueño después de cada visita.</footer>
</body></html>`;
}

export async function shareCarnet(
  pet: Pet,
  records: PetTreatmentRecord[],
  notes: PetNote[] = []
): Promise<'shared' | 'printed'> {
  const html = carnetHtml(pet, records, notes);
  if (Platform.OS === 'web') {
    await Print.printAsync({ html });
    return 'printed';
  }
  const { uri } = await Print.printToFileAsync({ html });
  if (!(await Sharing.isAvailableAsync())) {
    await Print.printAsync({ uri });
    return 'printed';
  }
  await Sharing.shareAsync(uri, {
    mimeType: 'application/pdf',
    UTI: 'com.adobe.pdf',
    dialogTitle: `Carnet de ${pet.nombre}`,
  });
  return 'shared';
}
