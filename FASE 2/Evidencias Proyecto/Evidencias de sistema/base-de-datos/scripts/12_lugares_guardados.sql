SET client_encoding = 'UTF8';

CREATE TABLE IF NOT EXISTS lugares_guardados (
    usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    establecimiento_id INTEGER NOT NULL REFERENCES establecimientos(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (usuario_id, establecimiento_id)
);

CREATE INDEX IF NOT EXISTS idx_lugares_guardados_usuario
    ON lugares_guardados(usuario_id, created_at DESC);
