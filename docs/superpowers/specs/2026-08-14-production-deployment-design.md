# Déploiement production — cp-coaching.fr (PlanetHoster N0C)

## Contexte

Le projet dispose maintenant d'un hébergement PlanetHoster (panel N0C) avec le domaine
`cp-coaching.fr` déjà pointé et un certificat SSL déjà provisionné (AutoSSL). Ce document fige
l'architecture de mise en production et sert de base au plan d'implémentation.

Remplace la portion "backend Planethoster" de `docs/deploiement-planethoster.md`, qui décrivait
une architecture obsolète (sous-domaine API séparé, MySQL, intégration Lovable) — ce doc est mis à
jour en conséquence dans le cadre de ce travail.

> Ce dépôt est public : les identifiants d'hébergement (hôte SSH, login, noms de base de données)
> sont remplacés ci-dessous par des placeholders (`<SSH_HOST>`, `<SSH_USER>`, `<DB_NAME>`,
> `<DB_USER>`). Les valeurs réelles ont été communiquées hors dépôt (panel PlanetHoster N0C /
> conversation avec l'utilisateur) et ne doivent jamais être écrites dans un fichier committé.

## Constats serveur (relevés en lecture seule le 2026-08-14)

- Hébergement mutualisé CloudLinux/CageFS (branding N0C de PlanetHoster) — **pas d'accès root/sudo**.
- Compte SSH : `<SSH_USER>@<SSH_HOST>:5022`.
- `~/public_html` = unique webroot du compte, actuellement le placeholder par défaut.
- PHP 8.4 actif (sélecteur CloudLinux), extensions `pdo_pgsql`/`pgsql` présentes.
- **Composer et Node.js absents du serveur** → tout le build doit se faire côté CI, seuls les
  artefacts buildés sont envoyés sur le serveur.
- PostgreSQL 16.14 disponible en local (`localhost:5432`), un rôle/DB dédiés existent déjà :
  base `<DB_NAME>`, utilisateur `<DB_USER>` (mot de passe fourni hors dépôt, voir
  "Secrets").
- SSL déjà en place pour `cp-coaching.fr` (`~/ssl/cp-coaching.fr/`).
- Limites PHP confortables : 512M mémoire, pas de timeout d'exécution, upload 128M.
- Aucune clé SSH pré-existante dans `~/.ssh/authorized_keys` (dossier vide).

## Architecture retenue

**Un seul domaine** `cp-coaching.fr` sert à la fois l'API Laravel et le site (SPA React) — pas de
sous-domaine séparé, pas de Lovable (décisions confirmées avec l'utilisateur).

```
~/cp-coaching-app/          (code Laravel complet, hors webroot)
  ├── app/, routes/, ...
  ├── vendor/                (installé en CI, envoyé tel quel)
  ├── public/
  │     ├── index.php        (Laravel)
  │     ├── .htaccess         (Laravel, inchangé)
  │     ├── index.html        (build Vite — SPA)
  │     ├── assets/           (build Vite — JS/CSS hashés)
  │     ├── favicon.svg, robots.txt, sitemap.xml, pwa-*.png  (build Vite)
  │     └── ...
  ├── storage/                (jamais écrasé par le déploiement — uploads coach, logs)
  └── .env                    (créé une fois manuellement, jamais synchronisé/écrasé par la CI)

~/public_html  →  symlink vers ~/cp-coaching-app/public
```

Le frontend Vite est buildé en CI avec `VITE_API_BASE_URL=https://cp-coaching.fr/api`, puis copié
dans `backend/public/` avant l'envoi sur le serveur — Laravel et la SPA partagent donc le même
dossier `public/`, sans collision de noms de fichiers.

### Routage SPA côté Laravel

`routes/web.php` (actuellement vide) reçoit une route fallback qui sert le `index.html` buildé
pour toute requête GET qui n'est ni `/api/*` ni `/up` (health check) ni un fichier statique
existant (déjà géré par le `.htaccess` par défaut de Laravel, qui ne route vers `index.php` que si
le fichier demandé n'existe pas sur disque) :

```php
Route::get('/{any}', fn () => response()->file(public_path('index.html')))
    ->where('any', '^(?!api|up).*$');
```

Ça couvre `/`, `/login`, `/recettes`, `/entrainement`, `/entrainement/resume`, etc. — React Router
prend le relais côté client comme en local.

## Variables d'environnement de production

Le fichier `.env` réel est créé **une seule fois, manuellement, sur le serveur** (jamais dans le
dépôt ni synchronisé par la CI). Valeurs (noms de variables listés ici, valeurs sensibles jamais
committées) :

| Variable | Valeur |
|---|---|
| `APP_ENV` | `production` |
| `APP_DEBUG` | `false` |
| `APP_URL` | `https://cp-coaching.fr` |
| `APP_LOCALE` | `fr` |
| `DB_CONNECTION` | `pgsql` |
| `DB_HOST` | `localhost` |
| `DB_PORT` | `5432` |
| `DB_DATABASE` | `<DB_NAME>` |
| `DB_USERNAME` | `<DB_USER>` |
| `DB_PASSWORD` | *(secret — fourni par l'utilisateur, jamais committé)* |
| `CORS_ALLOWED_ORIGINS` | `https://cp-coaching.fr` |
| `FRONTEND_URL` | `https://cp-coaching.fr` |
| `FRONTEND_WORKOUT_URL` | `https://cp-coaching.fr/entrainement` |
| `COACH_SEED_NAME` | `Charles Pennone` |
| `COACH_SEED_EMAIL` | `charles@cp-coaching.fr` |
| `COACH_SEED_PASSWORD` | *(secret — généré, communiqué séparément après déploiement)* |
| `MAIL_MAILER` | `smtp` |
| `MAIL_HOST` | `<SSH_HOST>` |
| `MAIL_PORT` | `587` |
| `MAIL_ENCRYPTION` | `tls` |
| `MAIL_USERNAME` | `contact@cp-coaching.fr` |
| `MAIL_PASSWORD` | *(secret — fourni par l'utilisateur, jamais committé)* |
| `MAIL_FROM_ADDRESS` | `contact@cp-coaching.fr` |
| `MAIL_FROM_NAME` | `Charles Pennone Coaching` |
| `APP_KEY` | laissé vide dans le `.env` initial — généré directement sur le serveur via `php artisan key:generate --force` (étape manuelle 5 ci-dessous) |

La seed du compte coach (`DatabaseSeeder`) est déjà idempotente (`firstOrCreate` sur l'email) — pas
de données de test/fake clients, seulement le compte coach réel.

## Déploiement — clé SSH dédiée

Une nouvelle paire de clés SSH est générée spécifiquement pour ce déploiement (pas de réutilisation
d'une clé existante d'un autre projet) :
- Clé publique ajoutée à `~/.ssh/authorized_keys` sur le serveur.
- Clé privée stockée uniquement en secret GitHub (`DEPLOY_SSH_KEY`), jamais committée.

## GitHub Actions — workflow de déploiement

Déclenchement : push sur `master`.

1. Checkout
2. Setup Node 22 → `npm ci` → `npm run build` (avec `VITE_API_BASE_URL=https://cp-coaching.fr/api`
   en variable d'environnement du step) → produit `dist/`
3. Setup PHP 8.4 → `cd backend && composer install --no-dev --optimize-autoloader --no-interaction`
4. Copie `dist/*` dans `backend/public/`
5. `rsync` de `backend/` vers `~/cp-coaching-app/` sur le serveur (SSH, clé dédiée), en excluant
   explicitement `.env`, `storage/`, `.git`, `tests/`, `node_modules` — **sans `--delete`** dans un
   premier temps, pour éviter tout risque de suppression accidentelle (peut être revu plus tard).
6. Commandes distantes post-sync (via SSH) :
   - `mkdir -p storage/framework/{cache,sessions,views} storage/logs bootstrap/cache` (idempotent,
     garantit que ces dossiers existent sans écraser leur contenu existant)
   - `php artisan migrate --force`
   - `php artisan db:seed --force`
   - `php artisan config:cache && php artisan route:cache && php artisan view:cache`
   - `php artisan storage:link` (idempotent)

### Secrets GitHub à créer

`DEPLOY_SSH_HOST`, `DEPLOY_SSH_PORT`, `DEPLOY_SSH_USER`, `DEPLOY_SSH_KEY` — c'est tout ce dont la CI
a besoin ; la base de données, le mail et le compte coach vivent uniquement dans le `.env` du
serveur (jamais transmis à la CI).

## Étapes manuelles ponctuelles (hors CI, faites une fois)

1. Générer et ajouter la clé SSH dédiée au serveur.
2. `mkdir ~/cp-coaching-app` sur le serveur, `rm ~/public_html/welcome.html && rmdir ~/public_html
   && ln -s ~/cp-coaching-app/public ~/public_html` (remplace le placeholder par le symlink).
3. Premier `rsync` manuel (ou laisser le premier run de la CI le faire).
4. Créer `~/cp-coaching-app/.env` manuellement sur le serveur avec les valeurs ci-dessus.
5. `php artisan key:generate --force` (une fois, sur le serveur, pour fixer `APP_KEY` dans ce
   `.env` définitif).

## Vérification post-déploiement

- `https://cp-coaching.fr/up` → 200 (health check Laravel)
- `https://cp-coaching.fr/` → page d'accueil publique
- `https://cp-coaching.fr/recettes` → page recettes
- `https://cp-coaching.fr/admin/login` → connexion coach avec `charles@cp-coaching.fr`
- Test complet : création d'un client test côté `/admin`, activation, connexion athlète,
  séance, vérifier réception de l'email d'invitation (SMTP réel maintenant configuré)

## Rollback

Pas de `--delete` sur le rsync + `storage/` jamais touché = un déploiement cassé n'efface rien.
Rollback = redéployer un commit antérieur (re-déclenche le workflow). Les migrations ne sont pas
automatiquement réversibles ; en cas de migration problématique, rollback manuel via
`php artisan migrate:rollback --force` en SSH.
