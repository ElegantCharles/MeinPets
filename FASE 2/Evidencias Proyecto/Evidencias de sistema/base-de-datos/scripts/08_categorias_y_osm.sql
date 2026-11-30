SET client_encoding = 'UTF8';

DELETE FROM establecimientos WHERE categoria NOT IN ('veterinaria', 'laboratorio', 'peluqueria', 'pet_shop');

ALTER TABLE establecimientos DROP CONSTRAINT IF EXISTS establecimientos_categoria_check;
ALTER TABLE establecimientos ADD CONSTRAINT establecimientos_categoria_check
    CHECK (categoria IN ('veterinaria', 'laboratorio', 'peluqueria', 'pet_shop'));

ALTER TABLE establecimientos ADD COLUMN IF NOT EXISTS osm_id VARCHAR(30);
CREATE UNIQUE INDEX IF NOT EXISTS idx_establecimientos_osm_id ON establecimientos(osm_id);
