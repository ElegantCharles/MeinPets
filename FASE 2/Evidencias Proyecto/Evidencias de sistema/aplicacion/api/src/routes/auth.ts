import crypto from 'crypto';
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { pool } from '../db/pool';
import { env } from '../config/env';
import { requireAuth } from '../middleware/auth';
import { HttpError, isUniqueViolation } from '../lib/errors';
import { parse } from '../lib/validation';
import { mailConfigured, sendMail } from '../lib/mail';

const router = Router();

const SALT_ROUNDS = 10;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const REQUIRED = 'Todos los campos son obligatorios';
const DUMMY_HASH = bcrypt.hashSync('contrasena-inexistente', SALT_ROUNDS);

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  skipSuccessfulRequests: true,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Demasiados intentos. Intenta de nuevo en unos minutos' },
});

export const TERMS_VERSION = '2026-11';

const requiredText = z.string({ error: REQUIRED }).trim().min(1, REQUIRED);

const newPassword = z
  .string({ error: REQUIRED })
  .min(1, REQUIRED)
  .refine(
    (value) => value.length >= 8 && /[a-zA-Z]/.test(value) && /[0-9]/.test(value),
    'La contraseña debe tener al menos 8 caracteres e incluir letras y números'
  )
  .refine(
    (value) => Buffer.byteLength(value) <= 72,
    'La contraseña no puede superar los 72 caracteres'
  );

const registerBody = z.object({
  email: requiredText
    .toLowerCase()
    .max(255, 'El formato del correo electrónico no es válido')
    .regex(EMAIL_REGEX, 'El formato del correo electrónico no es válido'),
  nombre_completo: requiredText.max(150, 'El nombre completo no puede superar los 150 caracteres'),
  password: newPassword,
  acepta_terminos: z.literal(true, { error: 'Debes aceptar los términos y la política de privacidad' }),
});

const loginBody = z.object({
  email: requiredText.toLowerCase(),
  password: z.string().min(1),
});

const changePasswordBody = z.object({
  password_actual: z.string({ error: 'Escribe tu contraseña actual' }).min(1, 'Escribe tu contraseña actual'),
  password_nueva: newPassword,
});

const deleteAccountBody = z.object({
  password: z.string({ error: 'Escribe tu contraseña para confirmar' }).min(1, 'Escribe tu contraseña para confirmar'),
});

const USER_COLUMNS = 'id, email, nombre_completo, created_at, terminos_version, terminos_aceptados_en';

function signToken(user: { id: number; email: string }): string {
  return jwt.sign({ id: user.id, email: user.email }, env.jwt.secret, {
    algorithm: 'HS256',
    expiresIn: env.jwt.expiresIn as jwt.SignOptions['expiresIn'],
  });
}

async function checkPassword(userId: number | undefined, password: string) {
  const { rows } = await pool.query<{ id: number; email: string; password_hash: string }>(
    'SELECT id, email, password_hash FROM usuarios WHERE id = $1',
    [userId]
  );
  const user = rows[0];
  const matches = await bcrypt.compare(password, user?.password_hash ?? DUMMY_HASH);
  if (!user || !matches) {
    throw new HttpError(403, 'Tu contraseña actual no coincide. Revísala e intenta de nuevo.');
  }
  return user;
}

router.post('/auth/register', authLimiter, async (req, res) => {
  const { email, nombre_completo, password } = parse(registerBody, req.body);
  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

  try {
    const { rows } = await pool.query(
      `INSERT INTO usuarios (email, password_hash, nombre_completo, terminos_version, terminos_aceptados_en)
       VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP)
       RETURNING ${USER_COLUMNS}`,
      [email, passwordHash, nombre_completo, TERMS_VERSION]
    );
    res.status(201).json({ user: rows[0] });
  } catch (err) {
    if (isUniqueViolation(err)) {
      throw new HttpError(409, 'El correo electrónico ya está registrado');
    }
    throw err;
  }
});

router.post('/auth/login', authLimiter, async (req, res) => {
  const credentials = loginBody.safeParse(req.body);
  if (!credentials.success) {
    throw new HttpError(401, 'Credenciales inválidas');
  }
  const { email, password } = credentials.data;

  const { rows } = await pool.query(
    `SELECT id, email, password_hash, nombre_completo, created_at
     FROM usuarios
     WHERE email = $1`,
    [email]
  );
  const user = rows[0];

  const passwordMatches = await bcrypt.compare(password, user?.password_hash ?? DUMMY_HASH);
  if (!user || !passwordMatches) {
    throw new HttpError(401, 'Credenciales inválidas');
  }

  const token = signToken(user);

  res.json({
    token,
    user: {
      id: user.id,
      email: user.email,
      nombre_completo: user.nombre_completo,
      created_at: user.created_at,
    },
  });
});

router.get('/auth/me', requireAuth, async (req, res) => {
  const { rows } = await pool.query(`SELECT ${USER_COLUMNS} FROM usuarios WHERE id = $1`, [req.userId]);

  if (!rows[0]) {
    throw new HttpError(401, 'No autorizado');
  }
  res.json({ user: rows[0], terminos_vigentes: TERMS_VERSION });
});

const profileBody = z.object({
  nombre_completo: requiredText.max(150, 'El nombre completo no puede superar los 150 caracteres'),
  email: requiredText
    .toLowerCase()
    .max(255, 'El formato del correo electrónico no es válido')
    .regex(EMAIL_REGEX, 'El formato del correo electrónico no es válido'),
  password: z.string().optional(),
});

router.put('/auth/me', authLimiter, requireAuth, async (req, res) => {
  const { nombre_completo, email, password } = parse(profileBody, req.body);
  const { rows: current } = await pool.query<{ email: string }>('SELECT email FROM usuarios WHERE id = $1', [
    req.userId,
  ]);
  if (!current[0]) {
    throw new HttpError(401, 'No autorizado');
  }
  if (email !== current[0].email) {
    if (!password) {
      throw new HttpError(400, 'Para cambiar el correo, escribe tu contraseña');
    }
    await checkPassword(req.userId, password);
  }
  try {
    const { rows } = await pool.query(
      `UPDATE usuarios SET nombre_completo = $2, email = $3, updated_at = CURRENT_TIMESTAMP
       WHERE id = $1
       RETURNING ${USER_COLUMNS}`,
      [req.userId, nombre_completo, email]
    );
    res.json({ user: rows[0] });
  } catch (err) {
    if (isUniqueViolation(err)) {
      throw new HttpError(409, 'Ese correo ya tiene una cuenta en MeinPets');
    }
    throw err;
  }
});

router.post('/auth/terms', requireAuth, async (req, res) => {
  const { rows } = await pool.query(
    `UPDATE usuarios SET terminos_version = $2, terminos_aceptados_en = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
     WHERE id = $1
     RETURNING ${USER_COLUMNS}`,
    [req.userId, TERMS_VERSION]
  );
  res.json({ user: rows[0] });
});

router.post('/auth/password', authLimiter, requireAuth, async (req, res) => {
  const { password_actual, password_nueva } = parse(changePasswordBody, req.body);
  const user = await checkPassword(req.userId, password_actual);
  if (password_actual === password_nueva) {
    throw new HttpError(400, 'La contraseña nueva debe ser distinta de la actual');
  }
  const passwordHash = await bcrypt.hash(password_nueva, SALT_ROUNDS);
  await pool.query(
    `UPDATE usuarios
     SET password_hash = $2, password_cambiada_en = date_trunc('second', CURRENT_TIMESTAMP), updated_at = CURRENT_TIMESTAMP
     WHERE id = $1`,
    [user.id, passwordHash]
  );
  res.json({ token: signToken(user) });
});

router.delete('/auth/me', authLimiter, requireAuth, async (req, res) => {
  const { password } = parse(deleteAccountBody, req.body);
  const user = await checkPassword(req.userId, password);

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(
      `DELETE FROM mascotas m
       WHERE EXISTS (SELECT 1 FROM usuarios_mascotas um WHERE um.mascota_id = m.id AND um.usuario_id = $1)
         AND NOT EXISTS (SELECT 1 FROM usuarios_mascotas um WHERE um.mascota_id = m.id AND um.usuario_id <> $1)`,
      [user.id]
    );
    await client.query('DELETE FROM usuarios WHERE id = $1', [user.id]);
    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK').catch(() => undefined);
    throw err;
  } finally {
    client.release();
  }
  res.status(204).end();
});

const RESET_MINUTES = 30;
const RESET_MAX_ATTEMPTS = 5;
const RESET_INVALID = 'El código venció o no es válido. Pide uno nuevo.';

const forgotLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Ya pediste varios códigos. Espera unos minutos e intenta de nuevo' },
});

const forgotBody = z.object({
  email: requiredText.toLowerCase().max(255).regex(EMAIL_REGEX, 'El formato del correo electrónico no es válido'),
});

const resetBody = z.object({
  email: requiredText.toLowerCase(),
  codigo: z.string({ error: 'Escribe el código que te llegó' }).trim().regex(/^\d{6}$/, 'El código tiene 6 números'),
  password_nueva: newPassword,
});

const MAIL_UNAVAILABLE = 'No pudimos enviar el correo ahora. Intenta de nuevo más tarde';

function hashCode(userId: number, code: string): string {
  return crypto.createHash('sha256').update(`${userId}:${code}`).digest('hex');
}

router.post('/auth/forgot', forgotLimiter, async (req, res) => {
  const { email } = parse(forgotBody, req.body);
  if (env.isProduction && !mailConfigured()) {
    throw new HttpError(503, MAIL_UNAVAILABLE);
  }
  const { rows } = await pool.query<{ id: number; nombre_completo: string }>(
    'SELECT id, nombre_completo FROM usuarios WHERE email = $1',
    [email]
  );
  const user = rows[0];

  if (user) {
    const code = String(crypto.randomInt(0, 1000000)).padStart(6, '0');
    await pool.query('UPDATE recuperaciones_clave SET usado_en = CURRENT_TIMESTAMP WHERE usuario_id = $1 AND usado_en IS NULL', [user.id]);
    await pool.query(
      `INSERT INTO recuperaciones_clave (usuario_id, codigo_hash, expira_en)
       VALUES ($1, $2, CURRENT_TIMESTAMP + make_interval(mins => $3))`,
      [user.id, hashCode(user.id, code), RESET_MINUTES]
    );
    try {
      await sendMail({
        to: email,
        subject: 'Tu código para crear una contraseña nueva',
        text: `Hola, ${user.nombre_completo}.\n\nTu código de MeinPets es ${code}. Vence en ${RESET_MINUTES} minutos.\n\nSi no lo pediste, ignora este correo: tu contraseña sigue igual.`,
      });
    } catch (err) {
      console.error('No se pudo enviar el correo de recuperación', err);
      throw new HttpError(503, MAIL_UNAVAILABLE);
    }
  }

  res.json({ ok: true, minutos: RESET_MINUTES });
});

router.post('/auth/reset', authLimiter, async (req, res) => {
  const { email, codigo, password_nueva } = parse(resetBody, req.body);
  const { rows } = await pool.query<{ id: number; recuperacion: number; codigo_hash: string; intentos: number }>(
    `SELECT u.id, r.id AS recuperacion, r.codigo_hash, r.intentos
     FROM usuarios u
     JOIN recuperaciones_clave r ON r.usuario_id = u.id
     WHERE u.email = $1 AND r.usado_en IS NULL AND r.expira_en > CURRENT_TIMESTAMP
     ORDER BY r.created_at DESC
     LIMIT 1`,
    [email]
  );
  const pending = rows[0];
  if (!pending || pending.intentos >= RESET_MAX_ATTEMPTS) {
    throw new HttpError(400, RESET_INVALID);
  }

  const expected = Buffer.from(pending.codigo_hash, 'hex');
  const given = Buffer.from(hashCode(pending.id, codigo), 'hex');
  if (!crypto.timingSafeEqual(expected, given)) {
    await pool.query('UPDATE recuperaciones_clave SET intentos = intentos + 1 WHERE id = $1', [pending.recuperacion]);
    const left = RESET_MAX_ATTEMPTS - pending.intentos - 1;
    throw new HttpError(
      400,
      left > 0 ? `El código no coincide. Te quedan ${left} intentos.` : RESET_INVALID
    );
  }

  const passwordHash = await bcrypt.hash(password_nueva, SALT_ROUNDS);
  await pool.query(
    `UPDATE usuarios
     SET password_hash = $2, password_cambiada_en = date_trunc('second', CURRENT_TIMESTAMP), updated_at = CURRENT_TIMESTAMP
     WHERE id = $1`,
    [pending.id, passwordHash]
  );
  await pool.query('UPDATE recuperaciones_clave SET usado_en = CURRENT_TIMESTAMP WHERE id = $1', [pending.recuperacion]);
  res.json({ ok: true });
});

export default router;
