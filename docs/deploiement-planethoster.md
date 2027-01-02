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

`.github/workflows/deploy.yml` : tests sur toutes les branches, puis, pour `master` : copie de la base
(`scripts/backup-database.sh`), envoi sur le serveur, migrations, contrôle du site (`scripts/check-site.sh`). Si la copie
échoue, rien n'est envoyé. Si le contrôle échoue, le site est déjà à jour : décider d'un retour arrière.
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

### Remettre une copie de la base

Seulement si les données sont abîmées : tout ce qui a été écrit depuis la copie est perdu. En SSH, dans `~/cp-coaching-app` :

1. `php artisan down`, puis une copie de l'état actuel (`bash -s < backup-database.sh`).
2. `pg_restore --clean --if-exists --no-owner --no-privileges --single-transaction -h HÔTE -U UTILISATEUR -d BASE storage/backups/base-DATE.dump`
   (valeurs du `.env`).
3. Remettre en ligne le code de la même date, ou `php artisan migrate --force` avec le code actuel.
4. `php artisan cache:clear`, puis `php artisan up`. Le ménage repart à la première visite : il efface de nouveau ce dont le délai est passé.
5. Refaire à la main ce que la copie a fait revenir : clients supprimés, accords santé ou photos retirés depuis sa date.
   Noter ces demandes avant de commencer. Les photos supprimées depuis ne reviennent pas.

## Sauvegardes

- Avant chaque mise en ligne : copie de la base dans `storage/backups/`, lisible par le compte du serveur seulement, effacée après
  30 jours par `App\Services\DailyCleanup`. Jamais dans le dépôt ni dans les fichiers de GitHub Actions, publics.
  Elle protège d'une mise à jour ratée, pas de la perte du serveur : elle est sur la même machine.
- À confirmer avec l'hébergeur : sauvegarde régulière de la base, de `storage/app`, et de `APP_KEY` à part, ailleurs que sur ce serveur.
  Tester une restauration.

## Ménage quotidien

Pas de tâche planifiée. `App\Services\DailyCleanup` tourne après la première demande du jour reçue par Laravel (page ou API) :
fins d'accompagnement, photos, anciennes copies. L'accueil `/` peut être servi sans passer par Laravel.
