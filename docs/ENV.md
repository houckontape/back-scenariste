Variables d'environnement

Service Auth (services/auth)
- PORT: port HTTP (par défaut 4001)
- SERVICE_NAME: nom du service (auth-service)
- JWT_SECRET: clé secrète pour signer les JWT (obligatoire en prod)
- JWT_EXPIRES_IN: durée d'expiration des JWT (ex: 1h, 7d)
- MYSQL_HOST: hôte MySQL (127.0.0.1)
- MYSQL_PORT: port MySQL (3306)
- MYSQL_USER: utilisateur MySQL (root)
- MYSQL_PASSWORD: mot de passe MySQL
- MYSQL_DB: base de données (appdb)
- SEQUELIZE_LOGGING: true/false pour logs SQL
- REDIS_HOST: hôte Redis (127.0.0.1)
- REDIS_PORT: port Redis (6379)
- REDIS_PASSWORD: mot de passe Redis (optionnel)
- REDIS_DB: index de base Redis (0)

API Gateway (services/api-gateway)
- PORT: port HTTP de la gateway (4000)
- AUTH_SERVICE_URL: URL du service Auth (http://localhost:4001)

Shared (packages/shared)
- Utilise les mêmes variables MySQL/Redis que le service qui l'importe.
