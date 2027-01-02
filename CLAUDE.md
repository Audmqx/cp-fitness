# CP Coaching — consignes pour Claude

Site de Charles Pennone, coach sportif à Nice : page vitrine, espace client et espace coach.
En production sur https://cp-coaching.fr.

## Façon de travailler

- Répondre en français, simplement, sans jargon. Une seule action à la fois pour l'utilisateur.
- **Tout push sur `master` met le vrai site en ligne** si les tests passent (`.github/workflows/deploy.yml`,
  migrations comprises). Les autres branches lancent seulement les tests. Travailler sur une branche et demander un accord explicite avant tout push ou
  merge sur `master`.
- Ne jamais inventer un tarif, un avis client, un résultat ou un diplôme : demander.
- Le dépôt est public : ni mot de passe, ni clé, ni donnée de client dans le code, les tests ou les commits.

## Avis des experts (minimum 8/10)

Règle voulue par Charles : avant de valider une idée, un plan ou un travail terminé, le faire noter par les experts concernés
(`.claude/agents/`) en suivant `.claude/skills/avis-experts/SKILL.md`. Chaque expert consulté doit donner au moins 8/10 ; la plus basse note
décide. Sous 8, corriger et redemander, ou poser la question à Charles. Les gestes intermédiaires ne sont pas notés.
Une note ne remplace jamais l'accord explicite de Charles pour une mise en ligne, une dépense ou un envoi.

## Structure

- `src/` : front React 19 + Vite + TypeScript + Tailwind v4. Vitrine `/`, offres et prix `/tarifs` (`src/lib/offers.ts`), recettes `/recettes`, client
  `/entrainement`, coach `/admin`.
- `backend/` : API Laravel 13 (PHP 8.4), Sanctum. SQLite en local, PostgreSQL en production.
- `docs/api-contract.md` : contrat d'API, à mettre à jour avant toute divergence.
- `docs/deploiement-planethoster.md` : hébergement, mise en ligne, retour arrière, sauvegardes. Lovable et MySQL ne sont plus utilisés.
- `src/lib/legal-info.ts` : informations des pages légales (médiateur encore à renseigner).

## Identité visuelle (choix de Charles, janvier 2027)

Une seule marque partout, « CP Coaching » : **blanc pour découvrir, bleu nuit pour s’entraîner, or pour agir**.
Couleurs dans `src/index.css` seulement : bleu nuit par défaut (espaces, connexion), blanc sur les pages publiques
(`usePublicPage`), blocs bleu nuit avec la classe `nuit`. Titres `titre` (Archivo large penché), texte Instrument Sans.
L’or sur blanc est illisible en texte : utiliser `text-gold-text`.

## Vérifier avant de proposer une mise en ligne

- Front : `npm run build`, `npm run lint` et `npm test`, puis contrôle visuel en 375 px et 1280 px.
- Serveur (depuis `backend/`) : `php vendor/bin/phpunit` et `composer audit`.
- Après déploiement : accueil, `/recettes`, `/login` et pages légales sur le vrai site.

## Règles de contenu

- La politique de confidentialité (`src/pages/PrivacyPage.tsx`) décrit ce que fait le site. La mettre à jour en
  même temps que tout nouveau champ collecté, cookie, service tiers ou outil de mesure.
- Aucun contenu tiers (Instagram, vidéo, carte) ne se charge avant un clic du visiteur.
- Données de santé des clients : consentement explicite requis avant la collecte.
