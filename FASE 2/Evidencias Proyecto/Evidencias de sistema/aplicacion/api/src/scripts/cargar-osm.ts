import fs from 'fs';
import { pool } from '../db/pool';
import { migrate } from '../db/migrate';

const OVERPASS_URL = process.env.OVERPASS_URL || 'https://overpass-api.de/api/interpreter';
const REGION_AREA = 3600198847;
const MIN_LONGITUDE_CONTINENT = -75;
const DUPLICATE_METERS = 150;
const NO_ADDRESS = 'Sin dirección registrada';

const QUERY = `[out:json][timeout:240];
area(${REGION_AREA})->.region;
(
  nwr["amenity"="veterinary"](area.region);
  nwr["shop"="pet"](area.region);
  nwr["shop"="animal_feed"](area.region);
  nwr["shop"="pet_grooming"](area.region);
  nwr["shop"="hairdresser"]["name"~"canin|mascota|pet|groom",i](area.region);
  nwr["healthcare"="laboratory"]["healthcare:speciality"~"veterin",i](area.region);
);
out center tags;`;

type Category = 'veterinaria' | 'laboratorio' | 'peluqueria' | 'pet_shop';

interface OsmElement {
  type: 'node' | 'way' | 'relation';
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
}

interface PlaceRow {
  osmId: string;
  nombre: string;
  categoria: Category;
  direccion: string;
  telefono: string | null;
  horario: string | null;
  lat: number;
  lng: number;
}

function categoryOf(tags: Record<string, string>): Category | null {
  if (tags.healthcare === 'laboratory') return 'laboratorio';
  if (tags.shop === 'pet_grooming' || tags.shop === 'hairdresser') return 'peluqueria';
  if (tags.amenity === 'veterinary') return 'veterinaria';
  if (tags.shop === 'pet' || tags.shop === 'animal_feed') return 'pet_shop';
  return null;
}

function addressOf(tags: Record<string, string>): string {
  const street = tags['addr:street'];
  const number = tags['addr:housenumber'];
  const city = tags['addr:city'];
  const line = street ? [street, number].filter(Boolean).join(' ') : '';
  const full = [line, city].filter(Boolean).join(', ');
  return full || NO_ADDRESS;
}

function scheduleOf(raw: string | undefined): string | null {
  if (!raw) return null;
  const value = raw.trim();
  if (value === '24/7') return '24 Horas';
  const simple = value.match(/^(?:Mo-Su\s+)?(\d{1,2}:\d{2})\s*-\s*(\d{1,2}:\d{2})$/);
  if (simple) return `${simple[1]} - ${simple[2]}`;
  return value.slice(0, 150);
}

function toRow(element: OsmElement): PlaceRow | null {
  const tags = element.tags ?? {};
  const nombre = tags.name?.trim();
  const categoria = categoryOf(tags);
  const lat = element.lat ?? element.center?.lat;
  const lng = element.lon ?? element.center?.lon;
  if (!nombre || !categoria || lat === undefined || lng === undefined) return null;
  if (lng < MIN_LONGITUDE_CONTINENT) return null;
  return {
    osmId: `${element.type[0]}${element.id}`,
    nombre: nombre.slice(0, 150),
    categoria,
    direccion: addressOf(tags).slice(0, 255),
    telefono: (tags.phone || tags['contact:phone'] || '').trim().slice(0, 50) || null,
    horario: scheduleOf(tags.opening_hours),
    lat,
    lng,
  };
}

function meters(a: PlaceRow, b: PlaceRow): number {
  const rad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.sqrt(h));
}

function score(row: PlaceRow): number {
  return (row.direccion !== NO_ADDRESS ? 2 : 0) + (row.telefono ? 1 : 0) + (row.horario ? 1 : 0);
}

function dedupe(rows: PlaceRow[]): PlaceRow[] {
  const kept: PlaceRow[] = [];
  for (const row of rows) {
    const twin = kept.findIndex(
      (other) =>
        other.categoria === row.categoria &&
        other.nombre.toLowerCase() === row.nombre.toLowerCase() &&
        meters(other, row) < DUPLICATE_METERS
    );
    if (twin === -1) kept.push(row);
    else if (score(row) > score(kept[twin])) kept[twin] = row;
  }
  return kept;
}

async function loadElements(file: string | undefined): Promise<OsmElement[]> {
  if (file) {
    return (JSON.parse(fs.readFileSync(file, 'utf8')) as { elements: OsmElement[] }).elements;
  }
  const response = await fetch(OVERPASS_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'meinpets-carga/1.0' },
    body: `data=${encodeURIComponent(QUERY)}`,
  });
  if (!response.ok) {
    throw new Error(`Overpass respondió ${response.status}. Intenta de nuevo en unos minutos.`);
  }
  const data = (await response.json()) as { elements: OsmElement[] };
  if (process.env.OSM_GUARDAR) {
    fs.writeFileSync(process.env.OSM_GUARDAR, JSON.stringify(data));
  }
  return data.elements;
}

async function main() {
  await migrate();
  const elements = await loadElements(process.argv[2]);
  const rows = dedupe(elements.map(toRow).filter((row): row is PlaceRow => row !== null));

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    for (const row of rows) {
      await client.query(
        `INSERT INTO establecimientos (osm_id, nombre, categoria, direccion, telefono, horario_atencion, ubicacion)
         VALUES ($1, $2, $3, $4, $5, $6, ST_SetSRID(ST_MakePoint($7::float8, $8::float8), 4326))
         ON CONFLICT (osm_id) DO UPDATE SET
           nombre = EXCLUDED.nombre,
           categoria = EXCLUDED.categoria,
           direccion = EXCLUDED.direccion,
           telefono = EXCLUDED.telefono,
           horario_atencion = EXCLUDED.horario_atencion,
           ubicacion = EXCLUDED.ubicacion,
           updated_at = CURRENT_TIMESTAMP`,
        [row.osmId, row.nombre, row.categoria, row.direccion, row.telefono, row.horario, row.lng, row.lat]
      );
    }
    const removed = await client.query(
      'DELETE FROM establecimientos WHERE osm_id IS NOT NULL AND NOT (osm_id = ANY($1::text[]))',
      [rows.map((row) => row.osmId)]
    );
    await client.query('COMMIT');

    const counts = rows.reduce<Record<string, number>>((acc, row) => {
      acc[row.categoria] = (acc[row.categoria] ?? 0) + 1;
      return acc;
    }, {});
    console.log(`Lugares cargados: ${rows.length} (de ${elements.length} elementos de OpenStreetMap)`);
    console.log(counts);
    console.log(`Lugares retirados por ya no estar en OpenStreetMap: ${removed.rowCount ?? 0}`);
  } catch (err) {
    await client.query('ROLLBACK').catch(() => undefined);
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((err) => {
  console.error('No se pudo cargar OpenStreetMap:', err instanceof Error ? err.message : err);
  process.exit(1);
});
