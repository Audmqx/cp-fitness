# Déploiement — backend Planethoster + front GitHub/Lovable

Architecture: **1 dépôt GitHub racine** (l'app React, connectable à Lovable) + **backend Laravel
séparé** (`backend/`, déployé sur Planethoster, édité uniquement via Claude).

## 1. Backend Laravel sur Planethoster (mutualisé cPanel)

1. Créer un sous-domaine `api.votredomaine.com`.
2. Créer la base MySQL via **cPanel → MySQL Database Wizard** (base, utilisateur, mot de passe,
   tous privilèges).
3. Vérifier l'accès **SSH** et **Composer** (cPanel → Sécurité → Accès SSH ;
   `Software → Select PHP Version → Composer`).
4. Déployer `backend/` (Git cPanel ou SSH + `git clone` juste ce dossier, ou le repo entier avec
   `api.votredomaine.com` pointé sur `backend/public`).
5. `cd backend && composer install --no-dev --optimize-autoloader`.
6. `.env`: `DB_CONNECTION=mysql` + identifiants de la base, `APP_URL=https://api.votredomaine.com`,
   `CORS_ALLOWED_ORIGINS=https://votredomaine.com` (ou l'URL Lovable/Vercel du front en prod),
   `FRONTEND_URL=https://votredomaine.com` (sert à générer les liens d'invitation client),
   `MAIL_MAILER=smtp` + `MAIL_HOST`/`MAIL_PORT`/`MAIL_USERNAME`/`MAIL_PASSWORD` d'un compte email
   cPanel (Email Accounts → créer `noreply@votredomaine.com`, host/port SMTP visibles dans
   "Configurer le client de messagerie") — sans ça, l'email d'invitation automatique au client
   reste en `MAIL_MAILER=log` (écrit dans `storage/logs/laravel.log`, jamais envoyé).
7. `php artisan key:generate --force && php artisan migrate --force && php artisan storage:link`.
8. Document root du sous-domaine → `backend/public`. Activer AutoSSL.

## 2. Front React — dépôt GitHub connecté à Lovable + Claude

Le dépôt GitHub racine contient l'app React (`package.json` à la racine, pas de monorepo — c'est
une exigence de Lovable). `backend/` reste un simple sous-dossier du même repo (Lovable l'ignore,
Claude peut l'éditer).

1. Créer le dépôt GitHub, pousser ce repo tel quel (`git push`).
2. Dans Lovable: **Import from GitHub** → sélectionner ce dépôt. Lovable détecte le
   `package.json` React + Tailwind à la racine et active la sync bidirectionnelle sur la branche
   `main`. Toute modification faite dans Lovable crée un commit GitHub ; tout commit poussé
   (notamment par Claude) est resynchronisé dans Lovable.
3. `.env.production` (ou variables d'environnement du provider d'hébergement du front —
   Lovable publie lui-même, ou export vers Vercel/Netlify/Planethoster) :
   `VITE_API_BASE_URL=https://api.votredomaine.com/api`.
4. Si hébergement statique sur Planethoster plutôt que via Lovable/Vercel: `npm run build`,
   uploader le contenu de `dist/` à la racine d'un sous-domaine (`votredomaine.com` ou
   `app.votredomaine.com`), avec ce `.htaccess` pour le routage SPA (history mode) :

   ```apache
   <IfModule mod_rewrite.c>
     RewriteEngine On
     RewriteBase /
     RewriteRule ^index\.html$ - [L]
     RewriteCond %{REQUEST_FILENAME} !-f
     RewriteCond %{REQUEST_FILENAME} !-d
     RewriteRule . /index.html [L]
   </IfModule>
   ```

   Le dossier `/admin` n'a pas besoin de configuration serveur particulière : c'est une route
   côté client (React Router), gérée par le même `index.html`.

## 3. Migration des dossiers clients existants

1. Dans l'ancienne app (`legacy/CP_Coaching_Premium_V15.html`, utilisable en local le temps de la
   bascule), pour chaque dossier client: bouton **Exporter** → récupère le JSON.
2. `POST https://api.votredomaine.com/api/coach/clients/import` (authentifié en coach) avec ce
   JSON en corps de requête — crée le client + son programme dans la nouvelle base.
3. Vérifier dans `/admin` que chaque client importé a les bonnes données, puis "Renvoyer
   l'invitation" pour générer son lien d'activation permanent — envoyé automatiquement par email
   si le client a une adresse renseignée (sinon, le lien reste affiché à copier/partager
   manuellement, comme avant).
4. Une fois tous les dossiers migrés et vérifiés, retirer `legacy/CP_Coaching_Premium_V15.html`
   de toute distribution active (le garder en référence dans le repo suffit).

## 4. Sauvegardes

- Activer les sauvegardes automatiques MySQL de Planethoster (cPanel → Backup), ou un cron
  `mysqldump` quotidien vers un stockage externe.
- `backend/storage/app/public/logos` (logos coach) à inclure dans la sauvegarde de fichiers.
