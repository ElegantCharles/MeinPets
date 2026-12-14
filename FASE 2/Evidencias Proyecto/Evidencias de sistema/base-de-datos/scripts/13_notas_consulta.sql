SET client_encoding = 'UTF8';

CREATE TABLE IF NOT EXISTS notas_consulta (
    id SERIAL PRIMARY KEY,
    mascota_id INTEGER NOT NULL REFERENCES mascotas(id) ON DELETE CASCADE,
    usuario_id INTEGER REFERENCES usuarios(id) ON DELETE SET NULL,
    fecha DATE NOT NULL,
    lugar VARCHAR(120),
    motivo VARCHAR(120),
    indicaciones TEXT NOT NULL CHECK (char_length(trim(indicaciones)) BETWEEN 1 AND 2000),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_notas_consulta_mascota ON notas_consulta(mascota_id, fecha DESC, id DESC);
