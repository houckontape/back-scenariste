import { Router } from 'express';
import { AuthController } from '../controllers/AuthController.js';
import { authenticateJWT } from '../middlewares/auth.js';

/**
 * Routes d'authentification.
 */
export const authRouter = Router();

// Enregistrement (création de compte)
authRouter.post('/register', AuthController.register);

// Connexion
authRouter.post('/login', AuthController.login);

// Profil de l'utilisateur connecté
authRouter.get('/me', authenticateJWT, AuthController.me);
