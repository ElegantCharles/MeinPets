export interface TipStep {
  title: string;
  body: string;
}

export interface TipSource {
  label: string;
  url: string;
}

export interface Tip {
  id: string;
  title: string;
  steps: TipStep[];
  source?: TipSource;
}

export const TIPS_DISCLAIMER =
  'MeinPets no es un servicio veterinario. Esto es información general escrita en simple; quien conoce a tu mascota es tu veterinario y es con él con quien se decide.';

export const TIPS_SOURCES_NOTE = 'Las guías que enlazamos son de organizaciones veterinarias, no nuestras.';

export const TIPS: Tip[] = [
  {
    id: 'primeras-vacunas',
    title: 'Primeras vacunas',
    source: {
      label: 'Pautas de vacunación de la WSAVA (en español)',
      url: 'https://wsava.org/wp-content/uploads/2024/05/ESP.-J-of-Small-Animal-Practice-2024-Squires-2024-guidelines-for-the-vaccination-of-dogs-and-cats-compiled-by-the.pdf',
    },
    steps: [
      {
        title: 'Parte con un control',
        body: 'Lleva a tu cachorro o gatito a una veterinaria en sus primeras semanas contigo. Ahí te dirán qué vacunas tocan y cuándo.',
      },
      {
        title: 'Guarda el carnet de papel',
        body: 'Pide que anoten cada dosis. Luego regístrala en MeinPets para no perder la fecha del refuerzo.',
      },
      {
        title: 'Respeta los refuerzos',
        body: 'Algunas vacunas necesitan varias dosis. Si se atrasa una, consulta antes de seguir.',
      },
      {
        title: 'Paseos con calma',
        body: 'Pregunta en la veterinaria desde cuándo puede salir a la calle y juntarse con otros animales.',
      },
    ],
  },
  {
    id: 'desparasitar',
    title: 'Desparasitar',
    source: {
      label: 'Guía de desparasitación de ESCCAP (en español)',
      url: 'https://www.esccap.org/uploads/docs/bfljvkls_1272_ESCCAP_GL1__Spanish_v3_1p.pdf',
    },
    steps: [
      {
        title: 'Por dentro y por fuera',
        body: 'Hay desparasitación interna (lombrices) y externa (pulgas y garrapatas). Son productos distintos.',
      },
      {
        title: 'La dosis va según el peso',
        body: 'Por eso conviene pesar a tu mascota y anotar el peso en su ficha antes de comprar el producto.',
      },
      {
        title: 'Anota cada aplicación',
        body: 'Registra la dosis en MeinPets y te avisamos cuando toque la siguiente.',
      },
    ],
  },
  {
    id: 'calor',
    title: 'Calor del verano',
    source: {
      label: 'Guía oficial de animales y olas de calor (en español)',
      url: 'https://dsca.gob.es/sites/default/files/publicaciones/Guia-ola-calor-animales.pdf',
    },
    steps: [
      {
        title: 'Agua siempre',
        body: 'Deja agua fresca a la sombra y revisa que no se acabe durante el día.',
      },
      {
        title: 'Pasea temprano o tarde',
        body: 'Al mediodía el suelo quema las patas. Toca el pavimento con tu mano: si te quema a ti, a tu mascota también.',
      },
      {
        title: 'Nunca en el auto',
        body: 'Un auto cerrado se calienta muy rápido, aunque esté a la sombra o con la ventana un poco abierta.',
      },
      {
        title: 'Atento a las señales',
        body: 'Si jadea mucho, babea o está decaído con calor, llévalo a la sombra y llama a una veterinaria.',
      },
    ],
  },
  {
    id: 'leer-carnet',
    title: 'Cómo leer el carnet',
    steps: [
      {
        title: 'Fecha de aplicación',
        body: 'Es el día en que pusieron la vacuna o el desparasitante.',
      },
      {
        title: 'Próximo refuerzo',
        body: 'Es la fecha en que toca la siguiente dosis. MeinPets la sugiere, pero la que vale es la que indica tu veterinario.',
      },
      {
        title: 'Los colores',
        body: 'Verde es al día, amarillo es próximo y rojo es vencido. Siempre va con texto para que no dependas del color.',
      },
    ],
  },
  {
    id: 'urgencia',
    title: 'Señales de urgencia',
    steps: [
      {
        title: 'Cuándo llamar de inmediato',
        body: 'Si le cuesta respirar, sangra mucho, convulsiona, tuvo un golpe fuerte o comió algo tóxico.',
      },
      {
        title: 'Llama antes de salir',
        body: 'Así te esperan y te dicen qué hacer en el camino. En el mapa, «Urgencia» te muestra las veterinarias más cercanas.',
      },
      {
        title: 'Mantén la calma',
        body: 'Muévelo con cuidado y abrígalo. No le des remedios para personas.',
      },
      {
        title: 'Lleva su carnet',
        body: 'Desde la ficha puedes compartir el carnet en PDF con la veterinaria.',
      },
      {
        title: 'Ten un número a mano',
        body: 'Guarda en «Mis lugares» la veterinaria a la que sueles ir.',
      },
    ],
  },
];
