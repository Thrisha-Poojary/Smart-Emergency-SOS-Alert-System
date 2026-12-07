import cookieParser from 'cookie-parser';
import cors from 'cors';
import express, { NextFunction, Request, Response } from 'express';
import helmet from 'helmet';
import { checkDatabaseConnection } from './config/db';
import { env } from './config/env';
import authRoutes from './routes/auth.routes';
import alertsRoutes from './routes/alerts.routes';
import contactsRoutes from './routes/contacts.routes';
import profileRoutes from './routes/profile.routes';

const app = express();

// Trust Railway's reverse proxy in production so rate limiters read real client IPs
app.set('trust proxy', env.nodeEnv === 'production' ? 1 : false);

// Security headers and CORS restricted to configured frontend origins (normalized without trailing '/')
app.use(helmet());
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) {
        callback(null, true);
        return;
      }
      const normalized = origin.trim().replace(/\/+$/, '');
      if (env.allowedOrigins.includes(normalized)) {
        callback(null, true);
      } else {
        callback(null, false);
      }
    },
    credentials: true,
  })
);
app.use(express.json());
app.use(cookieParser());

// Phase 1 health check endpoint preserved
app.get('/api/health', async (_req: Request, res: Response) => {
  const dbStatus = await checkDatabaseConnection();

  res.status(200).json({
    success: true,
    message: 'Smart Emergency SOS API is running',
    data: {
      environment: env.nodeEnv,
      demoModeDefault: env.demoModeDefault,
      database: dbStatus,
    },
  });
});

// Phase 2 & 3 & 4 authentication, profile, emergency contacts, and alerts routes
app.use('/api/auth', authRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/contacts', contactsRoutes);
app.use('/api/alerts', alertsRoutes);

// 404 fallback for unknown API routes
app.use('/api/*', (_req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    message: 'API endpoint not found.',
  });
});

// Safe global error handler (never exposes stack traces or credentials)
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error('Unhandled server error:', err.message);
  res.status(500).json({
    success: false,
    message: 'An unexpected server error occurred.',
  });
});

app.listen(env.port, () => {
  console.log(`Server running on http://localhost:${env.port}`);
});
