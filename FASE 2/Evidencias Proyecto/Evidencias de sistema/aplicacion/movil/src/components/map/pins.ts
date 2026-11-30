import type { PinKey } from './mapShared';

export const PIN_IMAGES: Record<`pin-${PinKey}`, number> = {
  'pin-veterinaria': require('../../../assets/map/pin-veterinaria.png'),
  'pin-laboratorio': require('../../../assets/map/pin-laboratorio.png'),
  'pin-peluqueria': require('../../../assets/map/pin-peluqueria.png'),
  'pin-tienda': require('../../../assets/map/pin-tienda.png'),
};
