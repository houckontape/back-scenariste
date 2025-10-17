import Redis from 'ioredis';
import dotenv from 'dotenv';

dotenv.config();

/**
 * Instance Redis partagée.
 */
export let redis: Redis;

/**
 * Initialise le client Redis à partir des variables d'environnement.
 * Variables possibles: REDIS_HOST, REDIS_PORT, REDIS_PASSWORD, REDIS_DB
 */
export function initRedis(): Redis {
  if (redis) return redis;

  const host = process.env.REDIS_HOST || '127.0.0.1';
  const port = Number(process.env.REDIS_PORT || 6379);
  const password = process.env.REDIS_PASSWORD || undefined;
  const db = Number(process.env.REDIS_DB || 0);

  redis = new Redis({ host, port, password, db });

  return redis;
}

/**
 * Vérifie l'état de Redis avec la commande PING.
 */
export async function redisHealthcheck(): Promise<boolean> {
  const r = redis ?? initRedis();
  const res = await r.ping();
  if (res !== 'PONG') throw new Error('Redis ne répond pas');
  return true;
}

/**
 * Ferme la connexion Redis proprement.
 */
export async function closeRedis(): Promise<void> {
  if (redis) {
    await redis.quit();
    // @ts-expect-error: remise à undefined volontaire
    redis = undefined;
  }
}