import bcrypt from 'bcrypt';
import { User } from '../models/User.js';

/**
 * Service métier pour la gestion des utilisateurs.
 * Contient la logique de hachage des mots de passe et d'accès aux données.
 */
export class UserService {
  /**
   * Crée un utilisateur avec email, mot de passe et rôle.
   * - Hache le mot de passe avant l'enregistrement.
   */
  static async createUser(email: string, password: string, role: 'user' | 'admin' = 'user') {
    const existing = await User.findOne({ where: { email } });
    if (existing) throw new Error('Email déjà utilisé');

    const passwordHash = await bcrypt.hash(password, 10);
    return User.create({ email, passwordHash, role });
  }

  /**
   * Recherche un utilisateur par email.
   */
  static async findByEmail(email: string) {
    return User.findOne({ where: { email } });
  }

  /**
   * Vérifie qu'un mot de passe correspond au hachage stocké.
   */
  static async verifyPassword(password: string, passwordHash: string) {
    return bcrypt.compare(password, passwordHash);
  }
}