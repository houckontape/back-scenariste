import { createServer } from 'http';
import { createApp } from './app.js';
import { config } from './config/env.js';
import { initSequelize } from '@shared/libs';
import { syncUserModel } from './models/User.js';
import { initRedis } from '@shared/libs';

/**
 * Point d'entrée du service Auth.
 * - Initialise MySQL (Sequelize) et Redis
 * - Synchronise le modèle User (dev)
 * - Lance le serveur HTTP
 */
async function bootstrap() {
  try {
    // Initialiser les connexions
    initSequelize();
    initRedis();

    // Synchroniser le modèle utilisateur (en dev uniquement)
    if (process.env.NODE_ENV !== 'production') {
      await syncUserModel();
    }

    const app = createApp();
    const server = createServer(app);

    server.listen(config.port, () => {
      // eslint-disable-next-line no-console
      console.log(`[${config.serviceName}] écoute sur http://localhost:${config.port}`);
    });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('Erreur au démarrage du service Auth:', err);
    process.exit(1);
  }
}

bootstrap();