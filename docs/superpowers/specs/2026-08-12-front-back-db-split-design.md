# Découpage FRONT / BACK / BDD — Coach Fitness

Statut: approuvé, révisé le 2026-08-12 (pivot vers une app front unique pour compatibilité
Lovable). Remplace `legacy/CP_Coaching_Premium_V15.html` (app mono-fichier 100% client,
localStorage, partage via upload Litterbox 72h).

## Décisions actées

- Hébergement backend cible: Planethoster **mutualisé cPanel** → stack portable, pas de process
  Node persistant côté serveur.
- Backend: **Laravel + Sanctum (token API) + Eloquent**, BDD **MySQL/MariaDB** (seule option
  native sur cPanel mutualisé; PostgreSQL écarté pour cette raison — utilisé uniquement en local
  de dev dans ce repo faute de driver sqlite disponible).
- Mono-coach (un seul compte coach). Clients (sportifs) ont un vrai compte email + mot de passe.
- **Une seule app front** (React 19 + Vite + TypeScript + Tailwind v4 + shadcn/ui, React Router,
  Zustand), à la racine du repo — **pas un monorepo** — avec deux espaces de routes:
  - `/`, `/login`, `/activer/:token`, `/historique` — espace **athlète** (PWA offline-first,
    IndexedDB + synchro auto).
  - `/admin/*` — espace **coach** (dashboard: clients, programmes, nutrition, bilans, PDF,
    bibliothèque).
  Ce choix remplace la conception initiale à 2 apps Vue séparées: **Lovable** (utilisé par le
  coach pour continuer le projet visuellement) exige un dépôt GitHub avec un **unique
  `package.json` à la racine, sans monorepo/workspaces**, et ne sait éditer que du
  React+Vite+TS+Tailwind. Le backend Laravel, que Lovable ne sait pas éditer, reste géré via
  **Claude** (Claude Code) qui a accès à tout le repo.
- Persistance hybride en BDD: tables relationnelles pour ce qui est interrogé/authentifié
  (`coach`, `clients`, `workout_sessions_log`), colonne **JSON** `client_programs.data` pour tout
  ce que le coach édite/sauvegarde comme un seul document (phases, planning,
  séances/blocs/exercices, nutrition, bilans, suivi, progression, bilan mensuel, devis) —
  mapping quasi 1:1 avec l'actuel `getState()`/`saveJSON()` de l'app legacy, donc migration à
  faible risque.

## Repo

```
src/                 app React unique (front), Lovable se connecte ici
  pages/admin/        écrans coach (/admin/*)
  pages/athlete/       écrans sportif (/, /login, /activer, /historique)
  api/, stores/, db/, components/
backend/             Laravel API (édité par Claude uniquement, pas par Lovable)
docs/                specs, contrats API, guides de déploiement
legacy/              ancien fichier mono-fichier (référence, non déployé)
```

## Répartition des outils d'édition

- **Lovable** (coach): connecté au dépôt GitHub racine (le `package.json` React), sync
  bidirectionnelle — édite `src/**`. Ne touche jamais à `backend/`.
- **Claude** (Claude Code, via ce même dépôt GitHub): édite tout — `src/**` et `backend/**` —
  peut aussi lancer les serveurs de dev (`npm run dev`, `php artisan serve`) et prévisualiser
  dans un vrai navigateur piloté.

## Phases de livraison

1. Backend: schéma MySQL + API Laravel + auth coach/client (testable indépendamment du front).
2. App React: espace admin (parité fonctionnelle avec les 15 cartes existantes) + espace athlète
   (offline-first, remplace Litterbox).
3. Migration des dossiers clients existants (via le bouton **Exporter** déjà présent côté
   legacy) + déploiement Planethoster (backend) + push GitHub/connexion Lovable (front).

## Contrat API et schéma détaillés

Voir `docs/api-contract.md` et `backend/database/migrations/*` (source de vérité).
