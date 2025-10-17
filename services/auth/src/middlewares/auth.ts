import jwt from 'jsonwebtoken';
import createError from 'http-errors';
import { config } from '../config/env.js';
import { User } from '../models/User.js';

/**
 * Middleware d'authentification par JWT.
 * - Vérifie le header Authorization: Bearer <token>
 * - Décode le token et charge l'utilisateur minimal dans req.user
 */
export function authenticateJWT(req: any, _res: any, next: any) {
  const header = req.headers['authorization'] as string | undefined;
  if (!header || !header.startsWith('Bearer ')) return next(createError(401, 'Token manquant'));

  const token = header.slice('Bearer '.length);
  try {
    const payload = jwt.verify(token, config.jwtSecret) as { sub: number; role: string };
    req.auth = payload;
    // Attacher un objet utilisateur minimal (peut être enrichi si besoin)
    req.user = { id: payload.sub, role: payload.role } as Partial<User>;
    next();
  } catch {
    next(createError(401, 'Token invalide'));
  }
}

/**
 * Middleware d'autorisation par rôle.
 * - Vérifie que req.auth.role fait partie des rôles autorisés.
 */
export function authorizeRoles(...roles: Array<'user' | 'admin'>) {
  return (req: any, _res: any, next: any) => {
    const role = req.auth?.role as string | undefined;
    if (!role || !roles.includes(role as any)) return next(createError(403, 'Accès refusé'));
    next();
  };
}