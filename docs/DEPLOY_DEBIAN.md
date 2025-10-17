Déploiement sur Debian (Guide)

Ce guide couvre l'installation et le déploiement de l'API (gateway + service Auth) sur une distribution Debian récente.

1. Mises à jour système
- sudo apt update && sudo apt upgrade -y

2. Installation de Node.js LTS
- curl -fsSL https://deb.nodesource.com/setup_lts.x | sudo -E bash -
- sudo apt install -y nodejs build-essential
- node -v && npm -v

3. Installation de MySQL Server
- sudo apt install -y mysql-server
- sudo systemctl enable --now mysql
- sudo mysql_secure_installation
- Créez une base et un utilisateur:
  - sudo mysql -e "CREATE DATABASE appdb CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
  - sudo mysql -e "CREATE USER 'appuser'@'%' IDENTIFIED BY 'motdepassefort';"
  - sudo mysql -e "GRANT ALL PRIVILEGES ON appdb.* TO 'appuser'@'%'; FLUSH PRIVILEGES;"

4. Installation de Redis
- sudo apt install -y redis-server
- sudo systemctl enable --now redis-server

5. Cloner le projet et configurer l'environnement
- sudo apt install -y git
- git clone <VOTRE_REPO_URL> api-project && cd api-project
- cp services/auth/.env.example services/auth/.env
- cp services/api-gateway/.env.example services/api-gateway/.env
- Éditez les .env pour pointer vers MySQL/Redis (host, user, password, etc.) et définissez JWT_SECRET.

6. Installer les dépendances et builder
- npm install
- npm -w packages/shared run build
- npm -w services/auth run build
- npm -w services/api-gateway run build

7. Démarrage avec PM2 (recommandé)
- sudo npm i -g pm2
- pm2 start services/auth/dist/server.js --name auth-service --cwd $(pwd)
- pm2 start services/api-gateway/dist/server.js --name api-gateway --cwd $(pwd)
- pm2 save
- pm2 startup systemd  # suivez les instructions affichées

8. Reverse proxy Nginx (optionnel mais recommandé)
- sudo apt install -y nginx
- sudo tee /etc/nginx/sites-available/api-gateway.conf >/dev/null <<'NGINX'
server {
    listen 80;
    server_name api.mondomaine.com;

    location / {
        proxy_pass http://127.0.0.1:4000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
NGINX
- sudo ln -s /etc/nginx/sites-available/api-gateway.conf /etc/nginx/sites-enabled/
- sudo nginx -t && sudo systemctl reload nginx

9. Pare-feu (UFW)
- sudo apt install -y ufw
- sudo ufw allow OpenSSH
- sudo ufw allow 'Nginx Full'
- sudo ufw enable

10. Vérifications
- curl http://localhost:4000/health
- curl http://localhost:4001/health
- Tester l'inscription/connexion via la gateway

11. Mises à jour
- git pull
- npm install
- npm -w packages/shared run build && npm -w services/auth run build && npm -w services/api-gateway run build
- pm2 restart all

Conseils de prod
- Utiliser des mots de passe forts et des utilisateurs MySQL dédiés.
- Désactiver SEQUELIZE_LOGGING en prod.apt
- Utiliser HTTPS (Let’s Encrypt) via Nginx.
- Mettre en place une supervision (logs, redémarrages, monitoring).

12. Script d'installation Debian 13 (automatique)
- Un script Bash est fourni pour automatiser toute la configuration sur Debian 13: Nginx, PM2, MySQL, Redis, FTP (vsftpd), et HTTPS Let's Encrypt, y compris l'hébergement de l'app Angular et le proxy /api vers la gateway.
- Emplacement: docs/scripts/setup-debian13.sh
- Exemple d'exécution (en root):

```
cd /path/to/repo/docs/scripts
chmod +x setup-debian13.sh
DOMAIN=scenariste.tuxfarm.ovh \
EMAIL=votre.email@example.com \
FTP_USER=deployer FTP_PASSWORD='MotDePasseFort!' \
MYSQL_DB=appdb MYSQL_USER=appuser MYSQL_PASSWORD='MotDePasseDB!' \
APP_ROOT=/var/www/scenariste \
./setup-debian13.sh
```

- Ce que fait le script:
  - Installe Node.js LTS, Nginx, PM2, MySQL, Redis, UFW, vsftpd.
  - Crée le vhost Nginx pour servir l'Angular (APP_ROOT) et proxifier /api vers 127.0.0.1:4000.
  - Ouvre le pare-feu pour SSH/HTTP/HTTPS et FTP (ports passifs 40000-40100).
  - Crée optionnellement une base MySQL et un utilisateur si vous fournissez MYSQL_DB/USER/PASSWORD.
  - Crée un utilisateur FTP optionnel (FTP_USER) pointant sur APP_ROOT.
  - Demande le certificat Let's Encrypt et force le HTTPS si EMAIL est fourni et le DNS pointe correctement.

- Après exécution:
  - Déployez/relancez vos services Node avec PM2 (gateway sur 127.0.0.1:4000).
  - Uploadez les fichiers Angular dist/ dans APP_ROOT (via FTP ou scp).
  - Vérifiez: curl -I https://scenariste.tuxfarm.ovh et https://scenariste.tuxfarm.ovh/api/health
