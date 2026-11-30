import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { pool } from '../db/pool';
import { requireAuth } from '../middleware/auth';
import { requirePrincipalTutor } from '../lib/access';
import { HttpError } from '../lib/errors';
import { sendMail } from '../lib/mail';
import { parse, positiveInt } from '../lib/validation';

const router = Router();

router.use('/pets/:id/invitations', requireAuth);
router.use('/invitations', requireAuth);

const INVITE_DAYS = 7;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const inviteLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Ya enviaste varias invitaciones. Intenta de nuevo en un rato' },
});

const petId = positiveInt('Identificador de mascota inválido');
const invitationId = positiveInt('Identificador de invitación inválido');

const inviteBody = z.object({
  email: z
    .string({ error: 'Escribe el correo de la persona' })
    .trim()
    .toLowerCase()
    .max(255)
    .regex(EMAIL_REGEX, 'El correo no parece válido. Revisa que tenga @ y un dominio'),
});

const PENDING = `estado = 'pendiente' AND expira_en > CURRENT_TIMESTAMP`;

router.get('/pets/:id/invitations', async (req, res) => {
  const id = parse(petId, req.params.id);
  await requirePrincipalTutor(id, req.userId);
  const { rows } = await pool.query(
    `SELECT id, email, expira_en, created_at FROM invitaciones_mascota
     WHERE mascota_id = $1 AND ${PENDING}
     ORDER BY created_at DESC`,
    [id]
  );
  res.json({ invitations: rows });
});

router.post('/pets/:id/invitations', inviteLimiter, async (req, res) => {
  const id = parse(petId, req.params.id);
  const { email } = parse(inviteBody, req.body);
  await requirePrincipalTutor(id, req.userId);

  const { rows: already } = await pool.query(
    `SELECT 1 FROM usuarios_mascotas um JOIN usuarios u ON u.id = um.usuario_id
     WHERE um.mascota_id = $1 AND u.email = $2`,
    [id, email]
  );
  if (already[0]) {
    throw new HttpError(409, 'Esa persona ya cuida a esta mascota');
  }

  await pool.query(
    `UPDATE invitaciones_mascota SET estado = 'cancelada', respondida_en = CURRENT_TIMESTAMP
     WHERE mascota_id = $1 AND email = $2 AND estado = 'pendiente'`,
    [id, email]
  );
  const { rows } = await pool.query(
    `INSERT INTO invitaciones_mascota (mascota_id, invita_usuario_id, email, expira_en)
     VALUES ($1, $2, $3, CURRENT_TIMESTAMP + make_interval(days => $4))
     RETURNING id, email, expira_en, created_at`,
    [id, req.userId, email, INVITE_DAYS]
  );

  const { rows: info } = await pool.query<{ mascota: string; quien: string }>(
    `SELECT m.nombre AS mascota, u.nombre_completo AS quien
     FROM mascotas m, usuarios u WHERE m.id = $1 AND u.id = $2`,
    [id, req.userId]
  );

  let mailSent = true;
  try {
    await sendMail({
      to: email,
      subject: `${info[0].quien} te invitó a cuidar a ${info[0].mascota}`,
      text: `Hola.\n\n${info[0].quien} quiere compartir contigo la ficha y el carnet de salud de ${info[0].mascota} en MeinPets.\n\nAbre la app e inicia sesión (o crea tu cuenta) con este correo, ${email}. Verás la invitación en Mis mascotas. Vence en ${INVITE_DAYS} días.`,
    });
  } catch (err) {
    console.error('No se pudo enviar el correo de invitación', err);
    mailSent = false;
  }

  res.status(201).json({ invitation: rows[0], mail_enviado: mailSent });
});

router.delete('/pets/:id/invitations/:invitationId', async (req, res) => {
  const id = parse(petId, req.params.id);
  const inv = parse(invitationId, req.params.invitationId);
  await requirePrincipalTutor(id, req.userId);
  await pool.query(
    `UPDATE invitaciones_mascota SET estado = 'cancelada', respondida_en = CURRENT_TIMESTAMP
     WHERE id = $1 AND mascota_id = $2 AND estado = 'pendiente'`,
    [inv, id]
  );
  res.status(204).end();
});

async function myEmail(userId: number | undefined): Promise<string> {
  const { rows } = await pool.query<{ email: string }>('SELECT email FROM usuarios WHERE id = $1', [userId]);
  if (!rows[0]) throw new HttpError(401, 'No autorizado');
  return rows[0].email;
}

router.get('/invitations', async (req, res) => {
  const email = await myEmail(req.userId);
  const { rows } = await pool.query(
    `SELECT i.id, i.expira_en, m.id AS mascota_id, m.nombre AS mascota_nombre,
            e.nombre AS especie_nombre, r.nombre AS raza_nombre, u.nombre_completo AS invita_nombre
     FROM invitaciones_mascota i
     JOIN mascotas m ON m.id = i.mascota_id
     JOIN especies e ON e.id = m.especie_id
     LEFT JOIN razas r ON r.id = m.raza_id
     JOIN usuarios u ON u.id = i.invita_usuario_id
     WHERE i.email = $1 AND i.estado = 'pendiente' AND i.expira_en > CURRENT_TIMESTAMP
     ORDER BY i.created_at DESC`,
    [email]
  );
  res.json({ invitations: rows });
});

async function pendingFor(inv: number, email: string) {
  const { rows } = await pool.query<{ id: number; mascota_id: number }>(
    `SELECT id, mascota_id FROM invitaciones_mascota WHERE id = $1 AND email = $2 AND ${PENDING}`,
    [inv, email]
  );
  if (!rows[0]) {
    throw new HttpError(410, 'Esta invitación ya no sirve. Pídele a quien te invitó que la envíe otra vez');
  }
  return rows[0];
}

router.post('/invitations/:invitationId/accept', async (req, res) => {
  const inv = parse(invitationId, req.params.invitationId);
  const email = await myEmail(req.userId);
  const pending = await pendingFor(inv, email);

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(
      `INSERT INTO usuarios_mascotas (usuario_id, mascota_id, es_tutor_principal)
       VALUES ($1, $2, FALSE) ON CONFLICT (usuario_id, mascota_id) DO NOTHING`,
      [req.userId, pending.mascota_id]
    );
    await client.query(
      `UPDATE invitaciones_mascota SET estado = 'aceptada', respondida_en = CURRENT_TIMESTAMP WHERE id = $1`,
      [inv]
    );
    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK').catch(() => undefined);
    throw err;
  } finally {
    client.release();
  }
  res.json({ mascota_id: pending.mascota_id });
});

router.post('/invitations/:invitationId/reject', async (req, res) => {
  const inv = parse(invitationId, req.params.invitationId);
  const email = await myEmail(req.userId);
  await pendingFor(inv, email);
  await pool.query(
    `UPDATE invitaciones_mascota SET estado = 'rechazada', respondida_en = CURRENT_TIMESTAMP WHERE id = $1`,
    [inv]
  );
  res.status(204).end();
});

export default router;
