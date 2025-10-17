import dotenv from 'dotenv';

dotenv.config();

/**
 * Charge et expose la configuration de service Auth via les variables d'environnement.
 */
export const config = {
  port: Number(process.env.PORT || 4001),
  jwtSecret: process.env.JWT_SECRET || 'dev-secret',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '1h',
  // Base URL de ce service (utile pour logs)
  serviceName: process.env.SERVICE_NAME || 'auth-service',
};