# Workflow Lovable + Claude sur ce projet

## Répartition

| Outil | Peut éditer | Ne peut pas éditer |
|---|---|---|
| **Lovable** | `src/**` (app React: écrans `/admin/*` coach et `/` athlète, composants, styles Tailwind) | `backend/**` (Laravel/PHP) — Lovable ne sait pas générer/éditer de PHP |
| **Claude** (Claude Code, ce repo) | Tout: `src/**` et `backend/**`, migrations BDD, config déploiement | — |

## Pourquoi cette répartition

Lovable est un outil de génération/édition de code **React + Vite + TypeScript +
Tailwind/shadcn**, avec une contrainte technique stricte : le dépôt GitHub connecté doit avoir
**un seul `package.json` à la racine, pas de monorepo/workspaces**. C'est pour ça que l'app React
est à la racine du repo (pas dans un sous-dossier `frontend/`), et que le backend Laravel vit
dans `backend/` en tant que simple sous-dossier que Lovable ignore silencieusement (il ne
détecte que le `package.json` racine).

## Synchronisation GitHub

- Un seul dépôt GitHub pour tout le projet (front + backend + docs).
- Lovable fait une **sync bidirectionnelle** sur la branche `main` : chaque changement dans
  Lovable = un commit GitHub ; chaque commit poussé par ailleurs (par Claude, ou vous en local)
  est re-synchronisé côté Lovable.
- Règle pratique pour éviter les conflits : si vous travaillez sur `backend/` avec Claude pendant
  que Lovable est ouvert, ça ne pose pas de problème (Lovable ne touche pas à ce dossier). Si
  vous demandez à Claude de modifier `src/**` en même temps qu'une session Lovable active,
  sachez que les deux poussent sur `main` — préférez ne pas éditer le même fichier des deux
  côtés en même temps.

## Contrat commun

Les deux outils doivent respecter `docs/api-contract.md` (schéma BDD + endpoints REST) — c'est
la source de vérité partagée. Si Claude change un endpoint côté `backend/`, mettre à jour ce
fichier avant de laisser Lovable modifier l'appel correspondant côté front (et inversement).

## Démarrage local

- Front: `npm install && npm run dev` (port 5173, voir `.env` pour `VITE_API_BASE_URL`).
- Backend: `cd backend && composer install && php artisan serve` (port 8000 par défaut).
- Claude peut lancer les deux comme process de fond et prévisualiser dans un vrai navigateur
  piloté ; Lovable a son propre aperçu web intégré côté front uniquement.
