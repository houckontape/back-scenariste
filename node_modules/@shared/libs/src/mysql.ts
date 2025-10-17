import { Sequelize } from 'sequelize';
import dotenv from 'dotenv';

dotenv.config();

/**
 * Instance Sequelize partagée pour la connexion MySQL.
 */
export let sequelize: Sequelize;

/**
 * Initialise la connexion Sequelize à MySQL à partir des variables d'environnement.
 * Variables requises: MYSQL_HOST, MYSQL_PORT, MYSQL_USER, MYSQL_PASSWORD, MYSQL_DB
 */
export function initSequelize(): Sequelize {
  // Si déjà initialisé, renvoyer l'instance existante
  if (sequelize) return sequelize;

  const host = process.env.MYSQL_HOST || '127.0.0.1';
  const port = Number(process.env.MYSQL_PORT || 3306);
  const username = process.env.MYSQL_USER || 'root';
  const password = process.env.MYSQL_PASSWORD || '';
  const database = process.env.MYSQL_DB || 'appdb';
  const logging = process.env.SEQUELIZE_LOGGING === 'true' ? console.log : false;

  // Créer l'instance Sequelize
  sequelize = new Sequelize(database, username, password, {
    host,
    port,
    dialect: 'mysql',
    logging,
  });

  return sequelize;
}

/**
 * Vérifie l'état de la connexion MySQL.
 * Retourne true si la base répond, sinon lève une erreur.
 */
export async function sequelizeHealthcheck(): Promise<boolean> {
  const s = sequelize ?? initSequelize();
  await s.authenticate();
  return true;
}

/**
 * Ferme la connexion Sequelize proprement.
 */
export async function closeSequelize(): Promise<void> {
  if (sequelize) {
    await sequelize.close();
    // @ts-expect-error: remise à undefined volontaire
    sequelize = undefined;
  }
}