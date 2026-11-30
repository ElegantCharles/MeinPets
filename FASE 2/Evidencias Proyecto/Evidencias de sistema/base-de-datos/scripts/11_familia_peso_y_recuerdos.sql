SET client_encoding = 'UTF8';

CREATE TABLE IF NOT EXISTS invitaciones_mascota (
    id SERIAL PRIMARY KEY,
    mascota_id INTEGER NOT NULL REFERENCES mascotas(id) ON DELETE CASCADE,
    invita_usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    email VARCHAR(255) NOT NULL,
    estado VARCHAR(12) NOT NULL DEFAULT 'pendiente' CHECK (estado IN ('pendiente', 'aceptada', 'rechazada', 'cancelada')),
    expira_en TIMESTAMP WITH TIME ZONE NOT NULL,
    respondida_en TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_invitaciones_email ON invitaciones_mascota(email, estado);
CREATE INDEX IF NOT EXISTS idx_invitaciones_mascota ON invitaciones_mascota(mascota_id, estado);

CREATE TABLE IF NOT EXISTS pesos_mascota (
    id SERIAL PRIMARY KEY,
    mascota_id INTEGER NOT NULL REFERENCES mascotas(id) ON DELETE CASCADE,
    peso_kg NUMERIC(5, 2) NOT NULL CHECK (peso_kg > 0 AND peso_kg < 200),
    fecha DATE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_pesos_mascota ON pesos_mascota(mascota_id, fecha);

ALTER TABLE mascotas ADD COLUMN IF NOT EXISTS archivada_en TIMESTAMP WITH TIME ZONE;

ALTER TABLE comentarios DROP CONSTRAINT IF EXISTS comentarios_tipo_check;
ALTER TABLE comentarios ADD CONSTRAINT comentarios_tipo_check
    CHECK (tipo IN ('contacto', 'reporte_lugar', 'encuesta', 'sugerencia_lugar'));
