import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { User } from '../models/User.js';
import { UserService } from '../services/UserService.js';
import { config } from '../config/env.js';

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  role: z.enum(['user', 'admin']).optional(),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

/**
 * Contrôleur d'authentification (MVC - C)
 * Contient les méthodes liées à l'inscription, la connexion et la récupération du profil utilisateur.
 */
export class AuthController {
  /**
   * Inscription d'un nouvel utilisateur.
   * Corps requis: { email, password, role? }
   * Retour: { id, email, role }
   */
  static async register(req: any, res: any, next: any) {
    try {
      const { email, password, role } = registerSchema.parse(req.body);
      const user = await UserService.createUser(email, password, role);
      res.status(201).json({ id: user.id, email: user.email, role: user.role });
    } catch (err) {
      next(err);
    }
  }

  /**
   * Connexion d'un utilisateur existant.
   * Corps requis: { email, password }
   * Retour: { token, user: { id, email, role } }
   */
  static async login(req: any, res: any, next: any) {
    try {
      const { email, password } = loginSchema.parse(req.body);
      const user = await UserService.findByEmail(email);
      if (!user) return res.status(401).json({ message: 'Identifiants invalides' });

      const ok = await UserService.verifyPassword(password, (user as User).passwordHash);
      if (!ok) return res.status(401).json({ message: 'Identifiants invalides' });

      const token = jwt.sign({ sub: user.id, role: user.role }, config.jwtSecret, {
        expiresIn: config.jwtExpiresIn,
      });

      res.json({ token, user: { id: user.id, email: user.email, role: user.role } });
    } catch (err) {
      next(err);
    }
  }

  /**
   * Retourne le profil de l'utilisateur courant à partir du token.
   * Nécessite le middleware d'authentification.
   */
  static async me(req: any, res: any) {
    const user = req.user as User;
    res.json({ id: user.id, email: user.email, role: user.role });
  }
}