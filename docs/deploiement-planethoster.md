# Hébergement et mise en ligne de cp-coaching.fr

Le dépôt est public : aucun identifiant ni mot de passe ici. Les vraies valeurs sont dans le `.env` du serveur
et dans les secrets GitHub.

## Architecture

- Hébergement mutualisé PlanetHoster (panneau N0C), sans accès root. PHP 8.4, PostgreSQL 16. Ni Composer ni Node
  sur le serveur : tout est construit par GitHub Actions.
- Un seul domaine pour le site et l'API. `~/public_html` est un lien vers `~/cp-coaching-app/public`.
- Le site construit par Vite est copié dans `backend/public/`. `backend/routes/web.php` sert `index.html` pour toutes
  les adresses, sauf celles qui commencent par `api` ou `up` (une future page `/upload` ne marcherait donc pas).

## Mise en ligne

`.github/workflows/deploy.yml` : tests sur toutes les branches, puis envoi sur le serveur et migrations pour `master`.
Secrets GitHub : `DEPLOY_SSH_HOST`, `DEPLOY_SSH_PORT`, `DEPLOY_SSH_USER`, `DEPLOY_SSH_KEY`.

L'envoi ne touche jamais à `.env` ni à `storage/` (photos chiffrées, journaux). Il n'efface rien : les fichiers retirés
du dépôt restent sur le serveur tant qu'ils ne sont pas supprimés à la main.

## Réglages du serveur

`~/cp-coaching-app/.env` a été créé une fois à la main. Noms attendus : voir `backend/.env.example`. À garder en
production : `APP_ENV=production`, `APP_DEBUG=false`, `APP_URL`, `DB_CONNECTION=pgsql`, `CORS_ALLOWED_ORIGINS`,
`FRONTEND_URL`, `FRONTEND_WORKOUT_URL`, `QUEUE_CONNECTION=sync`, `CACHE_STORE=file`, `MAIL_*`. Ne jamais changer `APP_KEY` : elle déchiffre les photos des clients.

## Retour arrière

Remettre en ligne un commit antérieur. Les migrations ne reviennent pas en arrière toutes seules
(`php artisan migrate:rollback --force` en SSH, après avoir lu ce que la migration efface).

## Sauvegardes, à confirmer

Rien ne prouve encore que la base PostgreSQL est sauvegardée. À sauvegarder : la base, `storage/app`, et `APP_KEY`
à part. Tester une restauration.
