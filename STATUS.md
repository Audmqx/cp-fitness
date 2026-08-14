# Statut du projet — Coach Fitness

Refonte de `legacy/CP_Coaching_Premium_V15.html` (app mono-fichier, 100% client, localStorage,
partage via lien Litterbox expirant 72h) en architecture **FRONT (React) / BACK (Laravel) / BDD**.
Voir `docs/superpowers/specs/2026-08-12-front-back-db-split-design.md` pour le design complet et
`docs/api-contract.md` pour le contrat d'API/schéma faisant foi. **Note :** la BDD de conception
initiale ci-dessous mentionne MySQL — la production réelle (voir section "Déploiement" plus bas)
utilise PostgreSQL.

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
- **6 modules coach manquants comblés** après inspection module par module de l'app legacy en
  navigateur (protocoles de référence `MOB_ALL`/`CARDIO_ALL`/`FORCE_ALL` extraits exactement
  du code source, formule 1RM Epley extraite et reproduite à l'identique) : Bilan postural
  (posture globale, mobilité articulaire avec 3 niveaux de protocole Express/Standard/Complet,
  muscles raccourcis, douleurs, points d'attention), Tests physiques (cardio + force
  fonctionnelle), Suivi hebdomadaire (jours d'entraînement éditables, grille 8 semaines,
  fatigue, graphiques Chart.js assiduité/fatigue), Bilan mensuel (radar bien-être 6 axes,
  métriques personnalisées), Devis/Facture (en-tête complet, prestations, TVA, export PDF),
  Calculatrice 1RM (formule Epley vérifiée: `round(poids*(1+reps/30))`, résultat identique à
  l'original sur un cas testé : 100kg×8 → 127kg). Vérifiés en navigateur réel : clic sur un
  protocole charge bien les 3 tableaux (mobilité/cardio/force) simultanément avec confirmation
  si données existantes, comme dans l'original.
- **Bug d'import découvert et corrigé grâce aux tests avec données réelles** : un premier jeu
  de test client (export au format legacy, importé via un nouveau bouton "Importer (legacy)"
  ajouté à la liste des clients) a révélé que `LegacyProgramImporter.php` utilisait des noms de
  champs incompatibles avec le contrat front (clés bien-être en anglais `energy/sleep/...` au
  lieu du français `energie/sommeil/...` utilisé par le graphique radar, `weeklyTracking`
  exporté en tableau au lieu de l'objet `{dayLabels,weeks}` attendu, champs de mobilité/force
  nommés `movement/joints/limitSign` au lieu de `test/targetArea/alertLimit`, 3 champs
  d'objectifs — historique sportif/disponibilités/matériel — concaténés dans un seul champ au
  lieu d'être mappés un-à-un). Sans ce test, l'import de dossiers existants aurait
  silencieusement perdu ces données. Corrigé et reconfirmé par ré-import + lecture directe de
  l'API : tous les champs (objectifs, bien-être, suivi hebdo) arrivent maintenant intacts.
- **Métabolisme de base + anamnèse santé + vue de profil posturale + fibres nutrition
  comblés** après nouvelle passe d'inspection du legacy en navigateur (devtools side-by-side) :
  calculateur Mifflin-St Jeor (MB/DET/hydratation/déficit-surplus) avec sélecteurs NAP
  pro/sport/NEAT reproduisant exactement `getNAPMultiplier()`, vérifié en navigateur avec
  données réelles (75kg/178cm/30ans/Homme → MB 1718 kcal, DET 2319 kcal, hydratation 3.1L,
  identique aux calculs de `legacy/`) ; anamnèse santé complète (tags antécédents, tabac,
  alcool, médicaments, blessures) ; 3e vue posturale « Vue de profil » (`bpProfil`) ajoutée
  au Bilan postural avec ses propres options ; colonne fibres sur macros/aliments/repas et
  catégorie sur aliments (bibliothèque). Bug d'API découvert et corrigé pendant la
  vérification : `LegacyProgramImporter` ne mappait ni `napProSel/napSportSel/napNeatSel`
  (métabolisme), ni `bpProfil` (vue de profil), ni `nutM.f`/`item.f` (fibres) — ces données
  legacy étaient silencieusement perdues à l'import. Corrigé et reconfirmé par ré-import +
  lecture directe de l'API. Champ `monthlyNotes` mort (jamais consommé côté UI) retiré du
  contrat plutôt que laissé comme dette.
- **6 derniers écarts fonctionnels comblés** (progression de charges reliée au bilan mensuel
  dans l'export PDF, supersets "A1"/"A2" regroupés visuellement dans le pager athlète — port
  fidèle de `JJ_superLetter`/`JJ_buildPages`, bip sonore de fin de chrono — port fidèle de
  `JJ_playTones` en Web Audio API 3 tons, génération/adaptation automatique du plan de repas —
  port fidèle de `adaptRepas()` avec sa base de 92 aliments et ses templates de recettes par
  régime/allergies, email d'invitation automatique via Laravel Mail, code-splitting du bundle
  front). Tous vérifiés en conditions réelles :
  - **Progression/bilan mensuel** : sections ajoutées à l'export PDF (`ExportTab`), généré sans
    erreur console en navigateur réel.
  - **Supersets** : vérifié en renommant temporairement 2 exercices en `A1./A2.` sur un vrai
    client, ouvert dans l'app Workout — les deux exercices s'affichent bien empilés sur une
    seule page du pager (badge de bloc individuel par exercice, comme dans legacy), donnée
    restaurée après test.
  - **Bip sonore** : Web Audio API (3 tons 880/880/1046 Hz, mêmes enveloppes de gain que
    `JJ_playTones`) + vibration `[300,150,300]`, déclenché aux 2 mêmes points que legacy (fin
    de préparation, fin de chrono principal).
  - **Génération du plan de repas** : testé en navigateur sur un vrai client (Jean Dupont,
    75kg/178cm) — 4 repas régénérés avec aliments réels et grammages résolus, macros exactes
    (2319 kcal = 135g P×4 + 276g G×4 + 75g L×9), persisté et relu via l'API. Fidélité vérifiée
    ligne à ligne contre `adaptRepas()` (ratios macro par repas, seuils de déficit,
    ajustements fins) — 2 incohérences mineures du contenu legacy sciemment préservées à
    l'identique (non "corrigées") par exigence de fidélité.
  - **Email d'invitation** : `ClientInviteMail` (Laravel Mail, driver `log` en dev — passer à
    `MAIL_MAILER=smtp` en prod, voir `docs/deploiement-planethoster.md`), envoyé automatiquement
    à la création du client et au renvoi d'invitation si une adresse est renseignée ; vérifié
    par lecture du rendu HTML complet dans `storage/logs/laravel.log`.
  - **Code-splitting** : plus aucun chunk > 500KB. Bundle athlète (route `/`, PWA offline)
    passé de 1,14 Mo à 255 Ko — jsPDF/Chart.js/html2canvas ne sont plus jamais téléchargés par
    un sportif ; le dashboard coach (`/admin/*`) et ses onglets lourds (Export, Devis/Facture,
    Progression, Bilan mensuel, Suivi hebdo) chargent à la demande via `React.lazy`.



## Documentation livrée

- `docs/api-contract.md` — schéma BDD + forme JSON + tous les endpoints.
- `docs/deploiement-planethoster.md` — déploiement backend sur cPanel mutualisé + front via
  GitHub/Lovable ou hébergement statique.
- `docs/lovable-claude-workflow.md` — répartition Lovable (édite `src/**`) / Claude (édite tout,
  y compris `backend/**`), contrainte technique (1 seul `package.json` à la racine).

## Déploiement (fait — production vivante sur https://cp-coaching.fr)

Domaine unique, Laravel + SPA React servis depuis le même `public/`, PostgreSQL 16 (pas MySQL —
voir note ci-dessous), déploiement continu via GitHub Actions sur push `master`, repo public
`github.com/Audmqx/cp-fitness`. Lovable n'est plus utilisé pour ce projet ; toute mention de
MySQL ou Lovable ailleurs dans ce fichier décrit l'état du projet avant le déploiement (session du
2026-08-14) et ne reflète plus l'architecture réelle. Voir `docs/deploiement-planethoster.md` et
`docs/superpowers/specs/2026-08-14-production-deployment-design.md` pour l'architecture retenue,
`docs/superpowers/plans/2026-08-14-production-deployment.md` pour la procédure détaillée.

Le compte coach réel (`charles@cp-coaching.fr`) est seedé en production, l'envoi d'email
d'invitation (SMTP réel) et la création/suppression de client ont été testés de bout en bout en
conditions réelles (navigateur piloté sur le site en prod + vérification serveur).

### Dettes connues (issues des tests et de la revue post-déploiement du 2026-08-14)

- Aucun rate limiting global n'existait sur l'API — corrigé (`throttleApi()` + `RateLimiter::for('api', ...)`
  dans `AppServiceProvider`, 60 req/min).
- `DatabaseSeeder` lisait ses valeurs via `env()` directement, qui renvoie `null` une fois
  `config:cache` exécuté (systématique en prod) — corrigé en passant par `config/coach.php`, avec
  un garde-fou qui refuse de seeder un mot de passe par défaut si `COACH_SEED_PASSWORD` est absent.
- Le listing de répertoire Apache était actif sur `/assets/` (directive `Options -Indexes` mal
  placée dans un `<IfModule>` que LiteSpeed ne reconnaît pas) — corrigé.
- La chaîne de déploiement SSH masquait les échecs de `migrate`/cache derrière un `|| true` global
  — corrigé (`set -e`).
- `MonthlyBilanTab` (onglet "Bilan mensuel") plantait toute l'app (page blanche) — Chart.js
  nécessite `PointElement`/`LineElement` pour un graphique radar, non enregistrés — corrigé.
- La création/le renvoi d'invitation client plantait en 500 si l'envoi d'email échouait (domaine
  invalide, etc.), alors que le client était déjà créé en base — corrigé : l'échec d'envoi est
  maintenant catché et exposé via un champ `emailSent` dans la réponse, le coach peut partager le
  lien d'activation manuellement.
- Une requête API non authentifiée sans header `Accept: application/json` explicite plantait en
  500 (`Route [login] not defined`) au lieu d'un 401 — corrigé (route `login` dédiée renvoyant du
  JSON). Le frontend réel n'était pas affecté (axios envoie toujours ce header).
- La route de fallback SPA `^(?!api|up).*$` exclut tout chemin commençant littéralement par "api"
  ou "up" (ex. `/apikeys`, `/uploads` → 404 au lieu du fallback). Aucune route front actuelle n'est
  concernée ; à corriger en `^(?!api/|api$|up/|up$).*$` si une telle route est ajoutée un jour.
- Migration des dossiers clients existants (legacy → prod) : toujours à faire, voir
  `docs/deploiement-planethoster.md` section "Migration des dossiers clients existants".
