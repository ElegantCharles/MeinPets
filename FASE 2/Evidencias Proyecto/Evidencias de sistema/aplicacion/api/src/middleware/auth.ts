import type { RequestHandler } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { pool } from '../db/pool';
import { HttpError } from '../lib/errors';

const INVALID = 'Token inválido o expirado';

export const requireAuth: RequestHandler = async (req, _res, next) => {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    throw new HttpError(401, 'No autorizado');
  }

  let userId: number;
  let issuedAt: number;
  try {
    const payload = jwt.verify(header.slice(7).trim(), env.jwt.secret, { algorithms: ['HS256'] });
    if (typeof payload === 'string' || typeof payload.id !== 'number') {
      throw new Error('Token sin identificador');
    }
    userId = payload.id;
    issuedAt = typeof payload.iat === 'number' ? payload.iat : 0;
  } catch {
    throw new HttpError(401, INVALID);
  }

  const { rows } = await pool.query<{ changed: string | null }>(
    'SELECT FLOOR(EXTRACT(EPOCH FROM password_cambiada_en))::bigint AS changed FROM usuarios WHERE id = $1',
    [userId]
  );
  if (!rows[0]) {
    throw new HttpError(401, INVALID);
  }
  if (rows[0].changed !== null && issuedAt < Number(rows[0].changed)) {
    throw new HttpError(401, INVALID);
  }

  req.userId = userId;
  next();
};
