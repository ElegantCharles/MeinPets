SET client_encoding = 'UTF8';

CREATE TABLE IF NOT EXISTS recuperaciones_clave (
    id SERIAL PRIMARY KEY,
    usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    codigo_hash VARCHAR(64) NOT NULL,
    intentos INTEGER NOT NULL DEFAULT 0,
    expira_en TIMESTAMP WITH TIME ZONE NOT NULL,
    usado_en TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_recuperaciones_clave_usuario ON recuperaciones_clave(usuario_id);

CREATE TABLE IF NOT EXISTS comentarios (
    id SERIAL PRIMARY KEY,
    tipo VARCHAR(20) NOT NULL CHECK (tipo IN ('contacto', 'reporte_lugar', 'encuesta')),
    usuario_id INTEGER REFERENCES usuarios(id) ON DELETE SET NULL,
    establecimiento_id INTEGER REFERENCES establecimientos(id) ON DELETE SET NULL,
    tema VARCHAR(60),
    mensaje VARCHAR(1000),
    correo_respuesta VARCHAR(255),
    respuestas JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_comentarios_tipo ON comentarios(tipo, created_at);
