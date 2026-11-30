import express from 'express';
import cors from 'cors';
import { rateLimit } from 'express-rate-limit';
import { env } from './config/env';
import { errorHandler, notFound } from './lib/errors';
import healthRouter from './routes/health';
import authRouter from './routes/auth';
import speciesRouter from './routes/species';
import petsRouter from './routes/pets';
import treatmentsRouter from './routes/treatments';
import calendarRouter from './routes/calendar';
import mapRouter from './routes/map';
import feedbackRouter from './routes/feedback';
import invitationsRouter from './routes/invitations';

const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: env.rateLimitPerMinute,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Demasiadas solicitudes. Espera un minuto e intenta de nuevo' },
});

const securityHeaders: express.RequestHandler = (_req, res, next) => {
  res.set({
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'no-referrer',
    'Cross-Origin-Resource-Policy': 'cross-origin',
    'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
  });
  next();
};

const noStore: express.RequestHandler = (req, res, next) => {
  if (!req.path.startsWith('/map/')) {
    res.set('Cache-Control', 'no-store');
  }
  next();
};

export function createApp() {
  const app = express();

  app.disable('x-powered-by');
  if (env.trustProxy) {
    app.set('trust proxy', 1);
  }
  app.use(securityHeaders);
  app.use(cors(env.corsOrigins.length ? { origin: env.corsOrigins } : undefined));
  app.use(express.json({ limit: '100kb' }));

  app.use(healthRouter);
  app.use(
    '/api',
    apiLimiter,
    noStore,
    healthRouter,
    authRouter,
    speciesRouter,
    petsRouter,
    treatmentsRouter,
    calendarRouter,
    mapRouter,
    feedbackRouter,
    invitationsRouter
  );

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
