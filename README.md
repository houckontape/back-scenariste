# API Node.js Microservices (MVC) avec Auth, MySQL, Redis

Ce projet met en place une API en Node.js structurée en microservices et respectant le pattern MVC. Il inclut:
- Une librairie partagée pour la connexion à MySQL (Sequelize)
- Une librairie partagée pour Redis (ioredis)
- Un microservice d'authentification (inscription, connexion, profil) avec JWT et rôles
- Un API Gateway simple qui proxy les requêtes vers les microservices
- De la documentation d'installation, de configuration et un guide de déploiement Debian

Sommaire
- Architecture
- Prérequis
- Démarrage rapide (local)
- Endpoints principaux
- Variables d'environnement
- Déploiement sur Debian (résumé)

Architecture
- packages/shared: librairies partagées (MySQL/Redis)
- services/auth: microservice Auth (Express + MVC)
- services/api-gateway: passerelle HTTP (Express) qui redirige vers Auth

MVC dans le service Auth
- models: User (Sequelize)
- services: UserService (logique métier)
- controllers: AuthController (inscription, connexion, profil)
- routes: authRoutes (expose les endpoints)
- middlewares: authenticateJWT, authorizeRoles

Prérequis
- Node.js 18+
- MySQL 8+
- Redis 6+

Démarrage rapide (local)
1) Configurez MySQL et Redis en local et créez une base (par défaut appdb).  
2) Copiez les fichiers .env.example vers .env dans chaque service et ajustez les valeurs.
- services/auth/.env
- services/api-gateway/.env
3) Installez les dépendances et lancez en mode développement:
- npm install
- npm run start:dev
Cela démarre:
- packages/shared en mode watch (build TS)
- services/auth sur http://localhost:4001
- api-gateway sur http://localhost:4000

Endpoints (via API Gateway)
- POST http://localhost:4000/api/v1/auth/register
  Corps JSON: { "email": "user@example.com", "password": "secret123", "role": "user" }
  Réponse: { id, email, role }
- POST http://localhost:4000/api/v1/auth/login
  Corps JSON: { "email": "user@example.com", "password": "secret123" }
  Réponse: { token, user: { id, email, role } }
- GET http://localhost:4000/api/v1/auth/me
  Header: Authorization: Bearer <token>
  Réponse: { id, email, role }
- Health:
  - Gateway: GET /health
  - Auth: GET http://localhost:4001/health (vérifie MySQL & Redis)

Rôles
- Deux rôles simples: user, admin. Le middleware authorizeRoles(...roles) est disponible et prêt à l'emploi pour protéger des routes par rôle.

Variables d'environnement
- Voir docs/ENV.md pour la liste complète et les valeurs par défaut.

Tests rapides (curl)
- Inscription: curl -X POST http://localhost:4000/api/v1/auth/register -H "Content-Type: application/json" -d '{"email":"admin@example.com","password":"secret123","role":"admin"}'
- Connexion: curl -X POST http://localhost:4000/api/v1/auth/login -H "Content-Type: application/json" -d '{"email":"admin@example.com","password":"secret123"}'
- Profil: curl http://localhost:4000/api/v1/auth/me -H "Authorization: Bearer <TOKEN>"

Déploiement Debian (résumé)
- Installer Node.js, MySQL, Redis
- Configurer .env pour chaque service
- Utiliser PM2 ou systemd pour lancer les services
- Placer Nginx en reverse proxy devant la gateway
- Voir docs/DEPLOY_DEBIAN.md pour le guide détaillé

Notes
- En développement, la synchronisation automatique du modèle User est activée. En production, utilisez des migrations.
- Chaque méthode significative est commentée en français pour faciliter la maintenance.
