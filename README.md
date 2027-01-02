# CP Coaching

Site de Charles Pennone, coach sportif à Nice : page vitrine, espace client et espace coach.
En ligne sur https://cp-coaching.fr.

- `src/` : site et espaces (React, Vite, TypeScript, Tailwind).
- `backend/` : API (Laravel, PHP 8.4).
- `docs/api-contract.md` : contrat entre les deux.
- `docs/deploiement-planethoster.md` : hébergement et mise en ligne.
- `CLAUDE.md` : consignes de travail.

## Lancer en local

- Site : `npm ci && npm run dev` (port 5173, adresse de l'API dans `.env`, voir `.env.example`).
- API : `cd backend && composer install && cp .env.example .env && php artisan key:generate && touch database/database.sqlite && php artisan migrate --seed && php artisan serve`.
  Les réglages d'exemple créent une base SQLite et un compte coach local (`COACH_SEED_EMAIL`, `COACH_SEED_PASSWORD`).

## Vérifier

`npm run lint && npm test && npm run build`, puis `php vendor/bin/phpunit` depuis `backend/`.
