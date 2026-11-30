import { Router, type Request } from 'express';
import jwt from 'jsonwebtoken';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { pool } from '../db/pool';
import { env } from '../config/env';
import { HttpError } from '../lib/errors';
import { parse, positiveInt } from '../lib/validation';

const router = Router();

const feedbackLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Ya enviaste varios mensajes. Intenta de nuevo en un rato' },
});

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MESSAGE_REQUIRED = 'Cuéntanos qué pasó para poder ayudarte';
const MESSAGE_TOO_LONG = 'El mensaje no puede superar los 1000 caracteres';

const optionalMessage = z.preprocess(
  (value) => (typeof value === 'string' && value.trim() ? value.trim() : null),
  z.string().max(1000, MESSAGE_TOO_LONG).nullable()
);

const score = z.coerce.number({ error: 'Responde cada pregunta del 1 al 5' }).int().min(1).max(5);

const feedbackBody = z.discriminatedUnion(
  'tipo',
  [
    z.object({
      tipo: z.literal('contacto'),
      tema: z.string().trim().min(1, 'Elige un tema').max(60),
      mensaje: z.string({ error: MESSAGE_REQUIRED }).trim().min(1, MESSAGE_REQUIRED).max(1000, MESSAGE_TOO_LONG),
      correo_respuesta: z
        .string()
        .trim()
        .toLowerCase()
        .max(255)
        .regex(EMAIL_REGEX, 'El correo no parece válido. Revisa que tenga @ y un dominio'),
    }),
    z.object({
      tipo: z.literal('reporte_lugar'),
      establecimiento_id: positiveInt('El lugar no es válido'),
      tema: z.enum(['telefono', 'cerrado', 'categoria', 'otra'], { error: 'Elige qué está mal' }),
      mensaje: optionalMessage,
    }),
    z.object({
      tipo: z.literal('sugerencia_lugar'),
      nombre: z.string({ error: 'Escribe el nombre del lugar' }).trim().min(1, 'Escribe el nombre del lugar').max(150),
      categoria: z.enum(['veterinaria', 'laboratorio', 'peluqueria', 'pet_shop'], { error: 'Elige una categoría' }),
      comuna: z.string({ error: 'Elige la comuna' }).trim().min(1, 'Elige la comuna').max(60),
      direccion: z.string({ error: 'Escribe la dirección' }).trim().min(1, 'Escribe la dirección').max(255),
      telefono: z.preprocess(
        (value) => (typeof value === 'string' && value.trim() ? value.trim() : null),
        z.string().max(50).nullable()
      ),
    }),
    z.object({
      tipo: z.literal('encuesta'),
      respuestas: z.array(score).length(5, 'Responde las 5 preguntas'),
      mensaje: optionalMessage,
    }),
  ],
  { error: 'El tipo de mensaje no es válido' }
);

function optionalUserId(req: Request): number | null {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) return null;
  try {
    const payload = jwt.verify(header.slice(7).trim(), env.jwt.secret, { algorithms: ['HS256'] });
    return typeof payload !== 'string' && typeof payload.id === 'number' ? payload.id : null;
  } catch {
    return null;
  }
}

router.post('/feedback', feedbackLimiter, async (req, res) => {
  const body = parse(feedbackBody, req.body);
  const userId = optionalUserId(req);

  if (body.tipo === 'reporte_lugar') {
    const { rowCount } = await pool.query('SELECT 1 FROM establecimientos WHERE id = $1', [body.establecimiento_id]);
    if (!rowCount) {
      throw new HttpError(404, 'Ese lugar ya no está en el mapa');
    }
  }

  await pool.query(
    `INSERT INTO comentarios (tipo, usuario_id, establecimiento_id, tema, mensaje, correo_respuesta, respuestas)
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [
      body.tipo,
      body.tipo === 'encuesta' ? null : userId,
      body.tipo === 'reporte_lugar' ? body.establecimiento_id : null,
      body.tipo === 'encuesta' ? null : body.tipo === 'sugerencia_lugar' ? body.categoria : body.tema,
      body.tipo === 'sugerencia_lugar' ? body.nombre : body.mensaje,
      body.tipo === 'contacto' ? body.correo_respuesta : null,
      body.tipo === 'encuesta'
        ? JSON.stringify(body.respuestas)
        : body.tipo === 'sugerencia_lugar'
          ? JSON.stringify({ comuna: body.comuna, direccion: body.direccion, telefono: body.telefono })
          : null,
    ]
  );

  res.status(201).json({ ok: true });
});

export default router;
