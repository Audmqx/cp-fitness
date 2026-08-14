# Déploiement Production cp-coaching.fr Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Déployer l'application (Laravel + SPA React) sur `cp-coaching.fr` (PlanetHoster N0C) avec un pipeline GitHub Actions qui build, envoie et migre automatiquement à chaque push sur `master`.

**Architecture:** Un seul domaine sert l'API Laravel et la SPA depuis le même `public/`. Le build (npm + composer) se fait entièrement en CI — le serveur mutualisé n'a ni Node ni Composer. Le déploiement se fait par `rsync` sur SSH avec une clé dédiée, sans jamais toucher `.env` ni `storage/` côté serveur.

**Tech Stack:** Laravel 11 (PHP 8.4), React 19 + Vite 8, PostgreSQL 16, GitHub Actions, rsync/SSH.

**Spec:** `docs/superpowers/specs/2026-08-14-production-deployment-design.md`

## Global Constraints

- Domaine unique : `https://cp-coaching.fr` (pas de sous-domaine `api.*`).
- Serveur mutualisé sans sudo — aucune commande nécessitant root.
- Aucun secret (mot de passe DB/mail, clé privée SSH, `APP_KEY`) ne doit apparaître dans un fichier committé au dépôt.
- `rsync` sans `--delete` ; `.env` et `storage/` toujours exclus de la synchronisation.
- Base de données : PostgreSQL, `DB_DATABASE=<DB_NAME>`, `DB_USERNAME=<DB_USER>`.
- Compte SSH serveur : `<SSH_USER>@<SSH_HOST>:5022`.
- Dépôt public : `<SSH_HOST>`, `<SSH_USER>`, `<DB_NAME>`, `<DB_USER>` sont des placeholders dans
  tous les fichiers de ce plan — remplacer par les vraies valeurs (déjà connues de l'exécutant)
  uniquement dans les commandes shell exécutées, jamais en les réécrivant dans un fichier committé.

---

## Task 1: Route de fallback SPA côté Laravel

**Files:**
- Modify: `backend/routes/web.php`
- Test: `backend/tests/Feature/SpaFallbackTest.php`

**Interfaces:**
- Produces: route `GET /{any}` (contrainte regex `^(?!api|up).*$`) qui sert `public_path('index.html')` — utilisée en production une fois le build frontend copié dans `backend/public/`.

- [ ] **Step 1: Write the failing tests**

```php
<?php

namespace Tests\Feature;

use Illuminate\Support\Facades\File;
use Tests\TestCase;

class SpaFallbackTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        File::put(public_path('index.html'), '<!doctype html><title>SPA marker</title>');
    }

    protected function tearDown(): void
    {
        File::delete(public_path('index.html'));
        parent::tearDown();
    }

    public function test_unknown_spa_route_serves_built_index_html(): void
    {
        $response = $this->get('/recettes');

        $response->assertOk();
        $response->assertSee('SPA marker', false);
    }

    public function test_root_path_serves_built_index_html(): void
    {
        $response = $this->get('/');

        $response->assertOk();
        $response->assertSee('SPA marker', false);
    }

    public function test_multi_segment_spa_route_serves_built_index_html(): void
    {
        $response = $this->get('/entrainement/resume');

        $response->assertOk();
        $response->assertSee('SPA marker', false);
    }

    public function test_unknown_api_path_returns_json_not_spa_html(): void
    {
        $response = $this->getJson('/api/this-route-does-not-exist');

        $response->assertStatus(404);
        $response->assertHeader('content-type', 'application/json');
    }

    public function test_health_check_route_still_works(): void
    {
        $response = $this->get('/up');

        $response->assertOk();
    }
}
```

- [ ] **Step 2: Run tests to verify they fail**

Run (from `backend/`): `php artisan test --filter=SpaFallbackTest`
Expected: FAIL — `/recettes`, `/`, `/entrainement/resume` return 404 (aucune route ne les gère encore).

- [ ] **Step 3: Add the fallback route**

Contenu complet de `backend/routes/web.php` :

```php
<?php

use Illuminate\Support\Facades\Route;

Route::get('/{any}', fn () => response()->file(public_path('index.html')))
    ->where('any', '^(?!api|up).*$');
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `php artisan test --filter=SpaFallbackTest`
Expected: PASS (5 tests).

- [ ] **Step 5: Run the full backend test suite to check for regressions**

Run: `php artisan test`
Expected: PASS — aucune régression sur les routes API existantes (la contrainte `(?!api|up)` doit laisser passer tous les tests de contrôleurs existants).

- [ ] **Step 6: Commit**

```bash
git add backend/routes/web.php backend/tests/Feature/SpaFallbackTest.php
git commit -m "Ajoute la route de fallback SPA pour servir le build React en production"
```

---

## Task 2: Générer la clé SSH de déploiement dédiée

**Files:**
- Create (local, hors dépôt) : `~/.ssh/cp_coaching_deploy` et `~/.ssh/cp_coaching_deploy.pub`

**Interfaces:**
- Produces: paire de clés dédiée — la clé publique est consommée par Task 3 (ajout au serveur), la clé privée par Task 6 (secret GitHub `DEPLOY_SSH_KEY`).

- [ ] **Step 1: Générer la paire de clés**

```bash
ssh-keygen -t ed25519 -f ~/.ssh/cp_coaching_deploy -N "" -C "github-actions-deploy-cp-coaching"
```

- [ ] **Step 2: Vérifier que les deux fichiers existent**

```bash
ls -la ~/.ssh/cp_coaching_deploy ~/.ssh/cp_coaching_deploy.pub
```
Expected: les deux fichiers existent, la clé privée a les permissions `600`.

Pas de commit — ces fichiers restent locaux, jamais dans le dépôt.

---

## Task 3: Préparer le serveur (dossier app, symlink, clé autorisée)

**Files:** aucun fichier local — opérations distantes via SSH sur `<SSH_USER>@<SSH_HOST>:5022`.

**Interfaces:**
- Consumes: clé publique produite par Task 2 (`~/.ssh/cp_coaching_deploy.pub`).
- Produces: `~/cp-coaching-app/` (répertoire vide prêt à recevoir le premier rsync), `~/public_html` → symlink vers `~/cp-coaching-app/public`, `~/.ssh/authorized_keys` contenant la clé de déploiement.

- [ ] **Step 1: Ajouter la clé publique dédiée au serveur**

```bash
cat ~/.ssh/cp_coaching_deploy.pub | ssh -p 5022 <SSH_USER>@<SSH_HOST> \
  'mkdir -p ~/.ssh && chmod 700 ~/.ssh && cat >> ~/.ssh/authorized_keys && chmod 600 ~/.ssh/authorized_keys'
```
(mot de passe du compte demandé une dernière fois pour cette étape)

- [ ] **Step 2: Vérifier la connexion par clé (sans mot de passe)**

```bash
ssh -p 5022 -i ~/.ssh/cp_coaching_deploy <SSH_USER>@<SSH_HOST> 'echo OK'
```
Expected: `OK`, sans prompt de mot de passe.

- [ ] **Step 3: Créer le répertoire applicatif et basculer public_html en symlink**

```bash
ssh -p 5022 -i ~/.ssh/cp_coaching_deploy <SSH_USER>@<SSH_HOST> '
  mkdir -p ~/cp-coaching-app/public &&
  rm -f ~/public_html/welcome.html &&
  rmdir ~/public_html &&
  ln -s ~/cp-coaching-app/public ~/public_html
'
```

- [ ] **Step 4: Vérifier le symlink**

```bash
ssh -p 5022 -i ~/.ssh/cp_coaching_deploy <SSH_USER>@<SSH_HOST> 'ls -la ~ | grep public_html'
```
Expected: `public_html -> /home/<SSH_USER>/cp-coaching-app/public`.

- [ ] **Step 5: Vérifier qu'Apache sert bien à travers le symlink (pas de `SymLinksIfOwnerMatch` bloquant)**

CloudLinux/CageFS bloque parfois les docroots symlinkés selon la config Apache — à vérifier avant de construire tout le reste du plan sur cette hypothèse :

```bash
ssh -p 5022 -i ~/.ssh/cp_coaching_deploy <SSH_USER>@<SSH_HOST> \
  'echo symlink-ok > ~/cp-coaching-app/public/_symlinktest.txt'
curl -sS https://cp-coaching.fr/_symlinktest.txt
ssh -p 5022 -i ~/.ssh/cp_coaching_deploy <SSH_USER>@<SSH_HOST> \
  'rm ~/cp-coaching-app/public/_symlinktest.txt'
```
Expected: `symlink-ok`. Si la requête `curl` renvoie une 403/404 au lieu du contenu, **arrêter le plan ici** — le symlink `public_html` n'est pas viable sur cet hébergement et l'architecture du Task 3/spec doit être révisée (option de repli : déployer le contenu de `public/` directement dans `~/public_html` et adapter les chemins `require` de `public/index.php` vers `../cp-coaching-app/`).

Pas de commit — opérations serveur uniquement.

---

## Task 4: Créer le `.env` de production sur le serveur

**Files:** aucun fichier local committé — le `.env` est écrit directement sur le serveur par SSH (jamais dans le dépôt, jamais transmis à la CI).

**Interfaces:**
- Consumes: `~/cp-coaching-app/` créé par Task 3.
- Produces: `~/cp-coaching-app/.env` avec `APP_KEY` généré, prêt pour le premier déploiement (Task 7).

- [ ] **Step 1: Générer un mot de passe fort pour le compte coach**

```bash
openssl rand -base64 18
```
Noter la valeur générée — c'est `COACH_SEED_PASSWORD`, à communiquer à l'utilisateur une fois le déploiement vérifié (Task 8), jamais à laisser dans l'historique de conversation au-delà de cette étape.

- [ ] **Step 2: Écrire le `.env` sur le serveur**

```bash
ssh -p 5022 -i ~/.ssh/cp_coaching_deploy <SSH_USER>@<SSH_HOST> "cat > ~/cp-coaching-app/.env" <<'ENV_EOF'
APP_NAME="Charles Pennone Coaching"
APP_ENV=production
APP_KEY=
APP_DEBUG=false
APP_URL=https://cp-coaching.fr
APP_LOCALE=fr
APP_FALLBACK_LOCALE=en
APP_FAKER_LOCALE=fr_FR

LOG_CHANNEL=stack
LOG_LEVEL=error

DB_CONNECTION=pgsql
DB_HOST=localhost
DB_PORT=5432
DB_DATABASE=<DB_NAME>
DB_USERNAME=<DB_USER>
DB_PASSWORD=REMPLACER_PAR_LE_MOT_DE_PASSE_BDD_FOURNI_HORS_DEPOT

SESSION_DRIVER=array
SESSION_LIFETIME=120

CACHE_STORE=file
QUEUE_CONNECTION=sync
FILESYSTEM_DISK=local

CORS_ALLOWED_ORIGINS=https://cp-coaching.fr
FRONTEND_URL=https://cp-coaching.fr
FRONTEND_WORKOUT_URL=https://cp-coaching.fr/entrainement

COACH_SEED_NAME="Charles Pennone"
COACH_SEED_EMAIL=charles@cp-coaching.fr
COACH_SEED_PASSWORD=REMPLACER_PAR_LE_MOT_DE_PASSE_GENERE_STEP_1

MAIL_MAILER=smtp
MAIL_HOST=<SSH_HOST>
MAIL_PORT=587
MAIL_ENCRYPTION=tls
MAIL_USERNAME=contact@cp-coaching.fr
MAIL_PASSWORD=REMPLACER_PAR_LE_MOT_DE_PASSE_MESSAGERIE_FOURNI_HORS_DEPOT
MAIL_FROM_ADDRESS=contact@cp-coaching.fr
MAIL_FROM_NAME="Charles Pennone Coaching"
ENV_EOF
```

⚠️ Avant d'exécuter : remplacer les trois placeholders (`REMPLACER_PAR_LE_MOT_DE_PASSE_GENERE_STEP_1`, `REMPLACER_PAR_LE_MOT_DE_PASSE_BDD_FOURNI_HORS_DEPOT`, `REMPLACER_PAR_LE_MOT_DE_PASSE_MESSAGERIE_FOURNI_HORS_DEPOT`) par leurs valeurs réelles **uniquement dans la commande exécutée en shell**, jamais dans ce fichier ni dans aucun fichier committé. Les mots de passe BDD et messagerie ont déjà été communiqués par l'utilisateur plus tôt dans la conversation ; ne pas les réécrire ici.

- [ ] **Step 3: Générer APP_KEY directement sur le serveur**

Ceci nécessite `vendor/autoload.php`, donc à exécuter seulement **après** le premier rsync (Task 7, Step 2) — laisser cette sous-étape en attente et y revenir à ce moment :

```bash
ssh -p 5022 -i ~/.ssh/cp_coaching_deploy <SSH_USER>@<SSH_HOST> \
  'cd ~/cp-coaching-app && php artisan key:generate --force'
```

- [ ] **Step 4: Vérifier les permissions du fichier**

```bash
ssh -p 5022 -i ~/.ssh/cp_coaching_deploy <SSH_USER>@<SSH_HOST> 'chmod 600 ~/cp-coaching-app/.env && ls -la ~/cp-coaching-app/.env'
```

Pas de commit.

---

## Task 5: Workflow GitHub Actions

**Files:**
- Create: `.github/workflows/deploy.yml`

**Interfaces:**
- Consumes: secrets GitHub `DEPLOY_SSH_HOST`, `DEPLOY_SSH_PORT`, `DEPLOY_SSH_USER`, `DEPLOY_SSH_KEY` (créés en Task 6).

- [ ] **Step 1: Écrire le workflow**

```yaml
name: Deploy

on:
  push:
    branches: [master]
  workflow_dispatch: {}

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout
        uses: actions/checkout@v4

      - name: Setup Node
        uses: actions/setup-node@v4
        with:
          node-version: "22"
          cache: "npm"

      - name: Install frontend dependencies
        run: npm ci

      - name: Build frontend
        run: npm run build
        env:
          VITE_API_BASE_URL: https://cp-coaching.fr/api

      - name: Setup PHP
        uses: shivammathur/setup-php@v2
        with:
          php-version: "8.4"
          extensions: mbstring, pdo_pgsql, pgsql, bcmath, curl, dom, fileinfo, filter, hash, openssl, pcre, tokenizer, xml
          coverage: none

      - name: Install backend dependencies
        working-directory: backend
        run: composer install --no-dev --optimize-autoloader --no-interaction

      - name: Merge frontend build into Laravel public/
        run: cp -r dist/. backend/public/

      - name: Install SSH key
        uses: webfactory/ssh-agent@v0.9.0
        with:
          ssh-private-key: ${{ secrets.DEPLOY_SSH_KEY }}

      - name: Add server to known_hosts
        run: |
          mkdir -p ~/.ssh
          ssh-keyscan -p ${{ secrets.DEPLOY_SSH_PORT }} ${{ secrets.DEPLOY_SSH_HOST }} >> ~/.ssh/known_hosts

      - name: Sync backend to server
        run: |
          rsync -avz \
            --exclude='.env' \
            --exclude='.env.*' \
            --exclude='storage/' \
            --exclude='.git' \
            --exclude='tests/' \
            --exclude='node_modules' \
            -e "ssh -p ${{ secrets.DEPLOY_SSH_PORT }}" \
            backend/ ${{ secrets.DEPLOY_SSH_USER }}@${{ secrets.DEPLOY_SSH_HOST }}:~/cp-coaching-app/

      - name: Run migrations, seed, and cache on server
        run: |
          ssh -p ${{ secrets.DEPLOY_SSH_PORT }} ${{ secrets.DEPLOY_SSH_USER }}@${{ secrets.DEPLOY_SSH_HOST }} '
            cd ~/cp-coaching-app &&
            mkdir -p storage/framework/cache storage/framework/sessions storage/framework/views storage/logs bootstrap/cache &&
            php artisan migrate --force &&
            php artisan db:seed --force &&
            php artisan config:cache &&
            php artisan route:cache &&
            php artisan view:cache &&
            php artisan storage:link || true
          '
```

- [ ] **Step 2: Commit**

```bash
git add .github/workflows/deploy.yml
git commit -m "Ajoute le workflow GitHub Actions de déploiement continu vers cp-coaching.fr"
```

(Ne pas pousser tout de suite — attendre que les secrets soient en place, Task 6, sinon le premier run échouera faute de secrets configurés. `git push` fait partie de Task 7.)

---

## Task 6: Secrets GitHub

**Files:** aucun — configuration via l'interface web GitHub (pas de `gh` CLI disponible sur cette machine).

**Interfaces:**
- Consumes: clé privée générée en Task 2 (`~/.ssh/cp_coaching_deploy`), host/port/user connus (`<SSH_HOST>` / `5022` / `<SSH_USER>`).
- Produces: 4 secrets consommés par le workflow de Task 5.

- [ ] **Step 1: Afficher la clé privée à copier**

```bash
cat ~/.ssh/cp_coaching_deploy
```

- [ ] **Step 2: Ajouter les 4 secrets sur GitHub**

Aller sur `https://github.com/Audmqx/cp-fitness/settings/secrets/actions` → **New repository secret**, créer :

| Nom | Valeur |
|---|---|
| `DEPLOY_SSH_HOST` | `<SSH_HOST>` |
| `DEPLOY_SSH_PORT` | `5022` |
| `DEPLOY_SSH_USER` | `<SSH_USER>` |
| `DEPLOY_SSH_KEY` | contenu complet affiché au Step 1 (bloc `-----BEGIN OPENSSH PRIVATE KEY-----` à `-----END OPENSSH PRIVATE KEY-----` inclus) |

- [ ] **Step 3: Vérifier**

La page des secrets doit lister les 4 noms (les valeurs ne sont jamais réaffichées par GitHub, c'est normal).

Pas de commit — configuration externe au dépôt.

---

## Task 7: Premier déploiement

**Files:** aucun nouveau fichier.

**Interfaces:**
- Consumes: Task 1 (code), Task 3 (serveur prêt), Task 4 (`.env` en place), Task 5 (workflow), Task 6 (secrets).

- [ ] **Step 1: Pousser la branche pour déclencher le workflow**

```bash
git push origin master
```

- [ ] **Step 2: Suivre l'exécution**

Aller sur `https://github.com/Audmqx/cp-fitness/actions`, ouvrir le run en cours. Corriger et relancer (`workflow_dispatch` ou nouveau commit) si une étape échoue.
Expected: toutes les étapes passent au vert, y compris `php artisan migrate --force`.

- [ ] **Step 3: Générer APP_KEY (suite du Task 4, Step 3, maintenant que vendor/ existe)**

```bash
ssh -p 5022 -i ~/.ssh/cp_coaching_deploy <SSH_USER>@<SSH_HOST> \
  'cd ~/cp-coaching-app && php artisan key:generate --force && php artisan config:cache'
```

- [ ] **Step 4: Vérifier que les migrations sont passées**

```bash
ssh -p 5022 -i ~/.ssh/cp_coaching_deploy <SSH_USER>@<SSH_HOST> \
  'cd ~/cp-coaching-app && php artisan migrate:status'
```
Expected: toutes les migrations listées comme `Ran`.

Pas de commit — vérification uniquement.

---

## Task 8: Vérification post-déploiement (smoke tests)

**Files:** aucun.

- [ ] **Step 1: Health check**

```bash
curl -sS -o /dev/null -w "%{http_code}\n" https://cp-coaching.fr/up
```
Expected: `200`.

- [ ] **Step 2: Home page publique**

```bash
curl -sS https://cp-coaching.fr/ | grep -o '<title>[^<]*</title>'
```
Expected: contient "Charles Pennone".

- [ ] **Step 3: Page recettes (route SPA multi-segment)**

```bash
curl -sS -o /dev/null -w "%{http_code}\n" https://cp-coaching.fr/recettes
```
Expected: `200`.

- [ ] **Step 4: API accessible**

```bash
curl -sS -o /dev/null -w "%{http_code}\n" https://cp-coaching.fr/api/coach/login -X POST -H "Content-Type: application/json" -d '{}'
```
Expected: `422` (erreur de validation JSON — prouve que l'API répond, pas juste le SPA fallback).

- [ ] **Step 5: Connexion coach**

Ouvrir `https://cp-coaching.fr/admin/login` dans un navigateur, se connecter avec `charles@cp-coaching.fr` et le mot de passe généré au Task 4 Step 1.
Expected: accès au dashboard coach.

- [ ] **Step 6: Communiquer le mot de passe coach à l'utilisateur**

Transmettre le mot de passe généré (hors dépôt, dans la conversation) en précisant qu'il doit être changé à la première connexion si l'app le permet, ou noté dans un gestionnaire de mots de passe.

Pas de commit.

---

## Task 9: Mettre à jour la documentation obsolète

**Files:**
- Modify: `docs/deploiement-planethoster.md`

**Interfaces:** aucune.

- [ ] **Step 1: Remplacer le contenu obsolète**

Remplacer les sections 1 et 2 du fichier (sous-domaine `api.*`, MySQL, Lovable) par une référence courte vers le nouveau doc :

```markdown
# Déploiement — cp-coaching.fr

Voir `docs/superpowers/specs/2026-08-14-production-deployment-design.md` pour l'architecture
retenue (domaine unique, déploiement CI-only via GitHub Actions) et
`docs/superpowers/plans/2026-08-14-production-deployment.md` pour la procédure détaillée.

Lovable n'est plus utilisé pour ce projet.
```

Conserver telles quelles les sections "3. Migration des dossiers clients existants" et "4. Sauvegardes" qui restent valables (en remplaçant "MySQL" par "PostgreSQL" dans la section Sauvegardes : `pg_dump` au lieu de `mysqldump`).

- [ ] **Step 2: Commit**

```bash
git add docs/deploiement-planethoster.md
git commit -m "Met à jour la doc de déploiement obsolète (domaine unique, Postgres, sans Lovable)"
```
