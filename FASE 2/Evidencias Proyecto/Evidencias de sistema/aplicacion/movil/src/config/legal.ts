export type LegalKind = 'terminos' | 'privacidad';

export interface LegalSection {
  title: string;
  body: string;
}

export interface LegalDocument {
  title: string;
  version: string;
  sections: LegalSection[];
}

export const LEGAL: Record<LegalKind, LegalDocument> = {
  terminos: {
    title: 'Términos de uso',
    version: 'Versión de noviembre de 2026',
    sections: [
      {
        title: 'Qué es MeinPets',
        body: 'Una app para guardar el carnet de salud de tus perros y gatos y encontrar lugares para ellos en la Región de Valparaíso.',
      },
      {
        title: 'No reemplaza al veterinario',
        body: 'Las fechas de refuerzo son sugerencias. Las decisiones de salud las tomas con tu veterinario.',
      },
      {
        title: 'Tu cuenta',
        body: 'Eres responsable de tus datos y de con quién compartes tus mascotas. Puedes eliminar tu cuenta cuando quieras.',
      },
      {
        title: 'Lugares del mapa',
        body: 'Los datos vienen de OpenStreetMap y pueden estar incompletos. Llama antes de ir, sobre todo en una urgencia.',
      },
    ],
  },
  privacidad: {
    title: 'Política de privacidad',
    version: 'Versión de noviembre de 2026',
    sections: [
      {
        title: 'Qué guardamos',
        body: 'Tu nombre y correo, los datos de tus mascotas y sus dosis. Nada más.',
      },
      {
        title: 'Tu ubicación',
        body: 'La usamos solo para ordenar los lugares por distancia. No la guardamos.',
      },
      {
        title: 'Calendario',
        body: 'Solo creamos en tu teléfono los recordatorios de refuerzos que tú pides.',
      },
      {
        title: 'Con quién se comparte',
        body: 'Con los cotutores que tú invitas. No vendemos ni cedemos tus datos.',
      },
      {
        title: 'Tus derechos',
        body: 'Puedes cambiar tu contraseña y borrar tu cuenta y tus datos desde Cuenta.',
      },
    ],
  },
};
