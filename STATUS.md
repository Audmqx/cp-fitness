# Statut du projet — Coach Fitness

Refonte de `legacy/CP_Coaching_Premium_V15.html` (app mono-fichier, 100% client, localStorage,
partage via lien Litterbox expirant 72h) en architecture **FRONT (React) / BACK (Laravel) / BDD
(MySQL)**. Voir `docs/superpowers/specs/2026-08-12-front-back-db-split-design.md` pour le design
complet et `docs/api-contract.md` pour le contrat d'API/schéma faisant foi.

## Fait et vérifié (test bout-en-bout réel, navigateur + backend Laravel + BDD)

- **Backend Laravel** (`backend/`) : Sanctum, migrations MySQL-compatibles (schéma hybride
  relationnel + colonne JSON `client_programs.data`), auth coach + auth client (activation par
  lien d'invitation, login), CRUD clients, sauvegarde/lecture de programme, bibliothèque
  perso coach, historique de séances, synchro idempotente des logs de séance, import legacy
  (`LegacyProgramImporter`, mapping vérifié champ par champ contre le fichier `legacy/`).
  23 routes API, toutes testées via `route:list` + smoke test curl + test navigateur réel.
- **Front unique React 19 + Vite + TypeScript + Tailwind v4 + shadcn/ui** (racine du repo,
  compatible Lovable — un seul `package.json`, pas de monorepo) :
  - Espace coach (`/admin/*`) : connexion, liste/création de clients avec lien d'invitation,
    fiche client à 8 onglets (Profil, Phases, Planning, Séances, Nutrition, Progression,
    Historique, Export PDF), bibliothèque d'exercices/aliments.
  - Espace athlète (`/`, `/login`, `/activer/:token`, `/historique`) : activation de compte,
    connexion, séance (validation de séries, fin de séance), historique — **offline-first**
    (cache IndexedDB du programme, file d'attente locale des séances terminées, synchro
    automatique au retour réseau, idempotente côté serveur).
- **Identité visuelle** : la palette shadcn par défaut (claire, neutre) ne reprenait pas la
  charte de `legacy/` (navy `#0B0D12` + or `#C9A84C`, extraite de `legacy/CP_Coaching_Premium_V15.html:26-31`).
  Corrigé après vérification côté à côte en navigateur réel des deux apps : `src/index.css`
  porte maintenant les mêmes tons (fond navy, accent or, rayon 8px identique) sur les tokens
  CSS shadcn (`--background`, `--primary`, etc.), dans une version plus épurée que l'original.
- **Flux vérifié en conditions réelles** (navigateur piloté + vrai serveur Laravel +
  vraie base de données) : connexion coach → création client → lien d'invitation → activation
  compte athlète → chargement du programme → édition de séance côté coach → sauvegarde →
  persistance confirmée après rechargement → séance loguée côté athlète → synchronisée →
  visible instantanément dans l'historique coach ET athlète. **Remplace entièrement le
  mécanisme Litterbox** (plus de lien à 72h, plus de réimport manuel de résultats).
- 2 bugs réels trouvés et corrigés pendant la vérification (pas seulement du code écrit sans
  test) : middleware Laravel `ConvertEmptyStringsToNull` corrompant le JSON du programme,
  guard Sanctum mal configuré rejetant les tokens client ; + plusieurs échappements unicode
  bruts dans du texte JSX (rendus littéralement `s\u00e9rie` au lieu de `série`) corrigés après
  détection visuelle en navigateur réel.
- **Parcours athlète reconstruit fidèlement** après inspection de l'app legacy réelle en
  navigateur (upload Litterbox déclenché depuis `legacy/`, app Workout générée ouverte et
  utilisée comme un vrai client) : écran "Prêt à commencer ?", chrono d'exercice (préparation
  3s puis décompte réel, ex-vérifié sur un décompte de 5s en conditions réelles), minuteur de
  récupération auto-déclenché après validation d'une série (durée = champ `rest` de
  l'exercice), pager d'exercices avec navigation ←/→ et barre de progression globale
  "X / Y séries", blocs texte (retour au calme) en sous-pager ligne par ligne, modale de
  confirmation de fin de séance, écran Résumé (notation Difficile/Correcte/Bien/Excellent,
  douleur/gêne + zone, commentaire) envoyé au coach avec le reste des données, page
  `/resume` dédiée (trophée + stats + détail par exercice), historique enrichi. Toute la
  chaîne testée en conditions réelles (navigateur piloté + Laravel + BDD) : séance démarrée →
  chrono réel exécuté jusqu'au bout → série validée avec repos réel → séance terminée →
  synchronisée → visible dans le résumé, l'historique athlète ET l'historique coach (avec
  badge de notation).


## Documentation livrée

- `docs/api-contract.md` — schéma BDD + forme JSON + tous les endpoints.
- `docs/deploiement-planethoster.md` — déploiement backend sur cPanel mutualisé + front via
  GitHub/Lovable ou hébergement statique.
- `docs/lovable-claude-workflow.md` — répartition Lovable (édite `src/**`) / Claude (édite tout,
  y compris `backend/**`), contrainte technique (1 seul `package.json` à la racine).

## Pas encore fait (hors scope de cette session, périmètre restant honnête)

- **Bilans posturaux & tests physiques** (`postureProtocol`, `physicalTests` dans le contrat) :
  colonnes/API déjà présentes dans `client_programs.data`, mais aucun écran d'édition dédié côté
  coach — les protocoles `MOB_ALL`/`CARDIO_ALL`/`FORCE_ALL` de l'app legacy (listes de
  référence par niveau) n'ont pas été portés.
- **Suivi hebdomadaire visuel** (`weeklyTracking`) et **bilan mensuel** (`monthlyMetrics`,
  `wellbeing`) : champs API présents, pas d'onglet UI dédié.
- **Devis/facture** (`invoice`) : champ API présent (vide), pas d'écran de saisie ni de PDF
  facture dédié (l'ExportTab ne génère que le PDF programme).
- **Graphiques d'assiduité/fatigue et radar bien-être** (existaient dans legacy via Chart.js) :
  non repris — seul le graphique de progression de charges (`loadProgress`) est implémenté.
- **Calculatrice 1RM** de l'app legacy : non portée.
- **Regroupement en superset** (exercices "A1"/"A2" partageant une page dans le pager legacy) :
  non repris, chaque exercice a sa propre page dans le nouveau pager (fonctionnellement
  correct, juste moins compact visuellement pour les supersets).
- **Son du chrono** (bip sonore de fin de décompte dans l'app legacy) : non repris, le décompte
  est uniquement visuel.
- **Envoi d'email d'invitation automatique** : le lien d'invitation est généré par l'API mais
  doit être partagé manuellement par le coach (copier/WhatsApp), comme décidé dans le design
  (pas de dépendance à un serveur mail).
- **Déploiement réel sur Planethoster** : non fait dans cette session (pas d'accès à un compte
  Planethoster) — le guide `docs/deploiement-planethoster.md` documente la procédure complète
  à exécuter.
- **Connexion effective à un dépôt GitHub + Lovable** : le repo est prêt (structure compatible)
  mais n'a pas été poussé sur GitHub ni connecté à un projet Lovable dans cette session (pas de
  compte/repo GitHub fourni).
- Code-splitting du bundle front (avertissement Vite sur un chunk > 500KB, à cause de
  jsPDF/Chart.js chargés dans le même bundle que le reste) — fonctionnel mais non optimisé.

## Prochaines étapes suggérées

1. Créer le dépôt GitHub, `git push`, connecter Lovable (voir `docs/lovable-claude-workflow.md`).
2. Déployer le backend sur Planethoster (voir `docs/deploiement-planethoster.md`), créer la
   base MySQL de prod, exécuter les migrations, seeder le compte coach
   (`COACH_SEED_EMAIL`/`COACH_SEED_PASSWORD` dans `backend/.env`).
3. Migrer les dossiers clients existants via `POST /api/coach/clients/import` (export JSON
   depuis l'app legacy).
4. Compléter les modules restants listés ci-dessus selon la priorité du coach (bilans
   posturaux/tests physiques et calculatrice 1RM sont probablement les plus utilisés au
   quotidien, à juger avec l'utilisateur final).
