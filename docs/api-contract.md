# Contrat API — Coach Fitness

Source de vérité pour `backend` (Laravel) et le front (app React unique, espaces `/admin/*`
coach et `/` athlète). Toute divergence doit être corrigée ici en premier. Auth: Sanctum, tokens
Bearer (pas de mode cookie SPA). Les chemins ci-dessous sont relatifs à `routes/api.php`
(préfixe `/api` déjà géré par Laravel, à ne pas répéter côté front — le front préfixe déjà via
`VITE_API_BASE_URL`).

## Schéma BDD (MySQL) — `backend/database/migrations`

```
coach
  id, name, email (unique), password, phone, logo_path (nullable),
  library JSON  -- { exercises: [{name,muscleGroup,equipment?,sets,reps,rir,rest,note,videoUrl}],
                --   foods: [{name,category,protein,carbs,fat,fiber,kcal}] }
  library_revision int default 0  -- +1 à chaque enregistrement
  timestamps

clients
  id, coach_id (FK coach.id),
  name, email (unique, nullable tant que non activé), password (nullable),
  phone, sex, age, height_cm, weight_kg, level, program_duration_weeks,
  status enum('invited','active','archived') default 'invited',
  invite_token (nullable, unique), invited_at, activated_at,
  messaging bool default true,  -- échanges écrits proposés (formule avec suivi)
  photos bool default false,  -- photos d'évolution ouvertes par le coach ; coupées : effacées
  coaching_ended_on date nullable, last_seen_at timestamp nullable,  -- servent à effacer les photos 3 mois après
  timestamps

client_programs
  id, client_id (FK clients.id, unique — relation 1:1),
  data JSON,  -- voir "Forme de program_data" ci-dessous ; startDate, sessions, phases, weeklySchedule et nutrition : version vue par le client
  draft JSON nullable,  -- { startDate, sessions, phases, weeklySchedule, nutrition } préparés par le coach, pas encore publiés
  revision int default 0,  -- +1 à chaque enregistrement du coach et à chaque effacement des données de santé
  timestamps

messages  -- échanges client/coach ; effacés au refus santé et après 12 mois (à chaque lecture, sans tâche planifiée)
  id, client_id (FK clients.id), client_uuid (unique par client, null pour le coach), from_coach bool,
  kind ('question'|'discomfort'|'checkin'|'reply'), exercise, body, data JSON { energy 1-5, difficulty 'easy'|'right'|'hard', pain, zone },
  read_at (lu ou traité par le destinataire), timestamps

progress_photos  -- fichiers chiffrés sur le disque `photos` (storage/app/photos), jamais en base ni dans public/
  id, client_id (FK clients.id), taken_on date, view ('front'|'side'|'back'), path (nom au hasard), created_at
  UNIQUE (client_id, taken_on, view)

photo_consents  -- une ligne par réponse, même forme que health_consents
  id, client_id (FK clients.id), granted bool, text_version, created_at

program_templates  -- programmes types du coach, sans donnée de client
  id, coach_id (FK coach.id), name, data JSON { description, level, sessions, phases, weeklySchedule }, revision int, timestamps

workout_sessions_log
  id, client_id (FK clients.id),
  client_uuid (string, unique per client_id — clé d'idempotence pour la synchro offline),
  performed_at datetime, duration_minutes int,
  session_id string nullable, session_label string nullable,  -- séance du programme ; nom au moment de la séance
  planned JSON nullable,  -- [{exercise,sets,reps,load,rir}] prévus ce jour-là, sans les notes du coach
  sets JSON,  -- { "<nom exercice>": [{load, reps, note}, ...], ... }
  total_sets int, total_kg decimal(8,2) nullable,
  rating tinyint nullable, pain_present boolean nullable (null : pas de réponse ou pas d'accord santé), pain_zone string nullable,
  comment text nullable,
  created_at
  UNIQUE (client_id, client_uuid)
```

```
client_password_resets, coach_password_resets  -- lien « mot de passe oublié », un par compte, 60 minutes
  client_id | coach_id (clé primaire, FK), token_hash (unique), created_at

health_consents  -- une ligne par réponse, jamais modifiée (preuve du consentement)
  id, client_id (FK clients.id), granted boolean, text_version string, created_at
```

### Forme de `client_programs.data` (JSON)

```jsonc
{
  "objectives": { "primary": "", "secondary": "", "constraints": "", "healthNotes": "", "otherDetails": "", "motivation": "" },
  "measurements": { "waist": null, "hips": null, "bodyFat": null },
  "metabolism": { "activityPro": "bureau", "activitySport": "s34", "activityNeat": "n0" }, // facultatif à l'enregistrement
  "nutritionAnamnesis": { "diet": "", "allergies": ["lait", "Brocoli"], "aversions": "" }, // allergies : aliments à éviter, familles ou ingrédients
  "healthAnamnesis": { "tags": [], "history": "", "medications": "", "injuries": "", "smoking": "", "alcohol": "" },
  "painPoints": [{ "zone": "", "type": "", "intensity": "", "trigger": "" }],
  "postureProtocol": { "mobility": [], "muscle": [] },
  "physicalTests": { "cardio": [], "strength": [] },
  "startDate": "2027-01-04", // ou null ; facultatif à l'enregistrement (absent : la date gardée ne change pas)
  "phases": [{ "label": "", "weeks": 0, "description": "", "intensityPct": 0, "color": "" }],
  "weeklySchedule": [{ "day": "", "description": "", "color": "", "sessionId": "A" }], // sessionId facultatif : sinon, séance cherchée dans description
  "sessions": [
    {
      "id": "s-3f2a…", // jamais réutilisé (anciennes séances : A, B, C…)
      "label": "Séance A", "subtitle": "",
      "blocks": [
        { "title": "", "isText": false, "rows": [{ "exercise": "", "sets": "", "reps": "", "rir": "", "rest": "", "load": "", "note": "", "videoUrl": "" }] },
        { "title": "", "isText": true, "lines": ["..."] }
      ]
    }
  ],
  "nutrition": {
    "macros": { "kcal": 0, "protein": 0, "carbs": 0, "fat": 0 },
    "meals": [{ "name": "", "recipe": "", "items": [{ "name": "", "protein": 0, "carbs": 0, "fat": 0 }] }],
    "rules": ["..."],
    "supplements": [{ "name": "", "dose": "", "timing": "", "note": "" }],
    "exampleDay": "perte|maintien|masse|null",
    "exampleDayNeeds": { "kcal": 2550, "protein": 135, "weightKg": 75, "heightCm": 178, "proteinPerKg": 1.8, "kcalAdjust": 0, "activity": { "pro": "", "sport": "", "neat": "" } },
    "week": { "days": [["p1", "m4", "c2", "m9"]], "dairy": true, "avoid": ["lait", "Brocoli"] } // ou null ; 7 jours de 4 plats (petit-déjeuner, déjeuner, collation, dîner), numéros de src/lib/meals.ts ; dairy faux : aucun laitage ajouté ; avoid : aliments évités quand la semaine a été faite
  },
  "weeklyTracking": [{ "weekIndex": 0, "daysDone": [false], "fatigueScore": 0, "comment": "" }],
  "loadProgress": [{ "label": "", "values": [null], "color": "" }],
  "measureLog": { // facultatif à l'enregistrement ; donnée de santé
    "metrics": [{ "id": "weight", "label": "Poids", "unit": "kg", "group": "body" /* ou "test" */, "hidden": false }],
    "records": [{ "date": "2026-12-31", "values": { "weight": 80.5 } }]
  },
  "wellbeing": {
    "energy": { "initial": 0, "current": 0 }, "sleep": { "initial": 0, "current": 0 },
    "recovery": { "initial": 0, "current": 0 }, "motivation": { "initial": 0, "current": 0 },
    "nutrition": { "initial": 0, "current": 0 }, "hydration": { "initial": 0, "current": 0 }
  },
  "monthlyMetrics": [{ "label": "", "start": 0, "current": 0, "unit": "", "step": 0, "direction": "" }]
}
```

## Endpoints

Auth coach (guard `sanctum`, ability `coach`):
- Connexion fermée (401) après 30 jours sans utilisation pour le coach, 90 pour un client ; chaque requête repousse la limite.
- Un e-mail prévient le titulaire quand son mot de passe change ; pour un changement d'adresse du coach, il part à l'ancienne adresse.
- `POST /api/coach/login` `{email,password}` → `{token}`
  - Les deux connexions (coach et client) sont limitées à 5 essais par minute et 20 par heure pour une même adresse
    e-mail depuis une même adresse IP, et à 20 essais par minute par adresse IP ; au-delà : 429 avec `Retry-After` (secondes)
- `POST /api/coach/logout`
- `GET /api/coach/me`
- `PUT /api/coach/account` `{name,email,phone,currentPassword}` ; `currentPassword` obligatoire pour changer l'e-mail (422 sinon), ce qui annule un lien « mot de passe oublié » en attente ; 5 demandes par minute et 20 par heure
- `PUT /api/coach/account/password` `{currentPassword,password}` → 204 ; 12 caractères minimum, 5 demandes par minute et 20 par heure (communes avec `PUT /account`), déconnecte les autres appareils et annule un lien « mot de passe oublié » en attente
- `POST /api/coach/forgot-password` `{email}` → 204 dans tous les cas (par adresse IP : 5 demandes par minute, 20 par heure ; 5 e-mails par heure et par compte, au-delà rien n'est envoyé) ; envoie un lien `/admin/nouveau-mot-de-passe/{token}` valable 60 minutes si le compte existe
- `POST /api/coach/reset-password` `{token,password}` → `{token}` ; 12 caractères minimum, 422 si le lien est expiré ou déjà utilisé ; déconnecte tous les appareils

Auth client (guard `sanctum`, ability `client`):
- `POST /api/client/activate` `{token,password}` → `{token,clientId}` (première connexion via lien d'invitation) ; 422 si le lien a plus de 14 jours ou a déjà servi ; déconnecte les autres appareils
- `POST /api/client/login` `{email,password}` → `{token,clientId}` ; `clientId` sert à l'appareil pour ne pas mélanger les séances de deux clients
- `POST /api/client/forgot-password` `{email}` → 204 dans tous les cas (par adresse IP : 5 demandes par minute, 20 par heure ; 5 e-mails par heure et par compte, au-delà rien n'est envoyé) ; envoie un lien `/nouveau-mot-de-passe/{token}` valable 60 minutes si le compte existe
- `POST /api/client/reset-password` `{token,password}` → `{token,clientId}` ; 422 si le lien est expiré ou déjà utilisé ; déconnecte les autres appareils
- `POST /api/client/logout`
- `GET /api/client/me`

Coach — gestion clients (auth coach requise):
- `GET /api/coach/clients` → liste `[{id,name,email,status,level,updatedAt,lastSessionAt}]` (`lastSessionAt` : dernière séance enregistrée, ou `null`)
- `POST /api/coach/clients` `{name,email,phone,sex,age,level,programDurationWeeks,parentalConsent?}` (`age` obligatoire ; sous 18 ans, `parentalConsent: true` exigé, non enregistré ; même règle au `PUT` quand la fiche devient celle d'un mineur, et un âge connu ne peut plus être vidé ; pour un mineur, seuls blessures, douleurs, allergies et fatigue sont enregistrés parmi les données de santé) → crée + génère `inviteLink`
- `GET /api/coach/clients/{id}` → `{client,program,revision,clientVersion}` ; `program` = dossier avec le brouillon s'il y en a un ; `clientVersion` = `{startDate,sessions,phases,weeklySchedule,nutrition}` vus par le client tant qu'un brouillon attend, sinon `null`
- `PUT /api/coach/clients/{id}` → met à jour les champs de profil envoyés (le front n'envoie que les champs modifiés) ; changer `email` annule l'invitation et le lien « mot de passe oublié » en attente
- `DELETE /api/coach/clients/{id}`
- `PUT /api/coach/clients/{id}/program` `{ ...forme program_data..., revision?, draft? }` → remplace tout le document (sauvegarde globale). `revision` différente de celle enregistrée : 409 `{message,current}` (`current` comme `GET /api/coach/clients/{id}`), rien n'est écrit ; absente (page ouverte avant une mise à jour) : 409 seulement si un brouillon attend. `draft: true` : startDate, sessions, phases, weeklySchedule et nutrition restent en brouillon, le reste du dossier est enregistré ; sinon tout est publié et le brouillon disparaît. Réponse : le document enregistré, plus `revision`, `clientVersion`, `healthConsent` (l'accord a pu être retiré pendant la saisie) et `weightKg` à jour : le poids du relevé le plus récent (`measureLog`, mesure `weight`) devient celui du profil quand il change, avec l'accord santé, jamais pour un mineur. La facturation se fait dans Abby : une clé `invoice` envoyée est ignorée
- `DELETE /api/coach/clients/{id}/draft?revision=` → 409 si la version n'est plus la bonne ; abandonne le brouillon, renvoie comme `GET /api/coach/clients/{id}`
- `DELETE /api/coach/clients/{id}/health-data` → efface les données de santé, brouillon compris, renvoie comme `GET /api/coach/clients/{id}`
- `POST /api/coach/clients/{id}/invite/resend` → régénère `inviteLink` (remplace le "lien expiré, réuploader" de Litterbox)
- `GET /api/coach/clients/{id}/session-loads` → `[{label,points:[{date,value}]}]` : charge en kilos la plus lourde de chaque séance, pour les exercices faits au moins deux fois dans les 60 dernières séances (12 exercices au plus, les plus récents d'abord). Même forme que `sessionLoads` côté client
- `GET /api/coach/clients/{id}/workout-logs?page=` → historique de séances réalisées (remplace l'import manuel de résultats)

Échanges (fermés — 403 `{message,closed}` — pour un mineur `minor`, si le coach les ferme `coach`, sans accord santé `consent`, après la date de fin `ended`) :
- `GET /api/coach/todo` → `[{type:"discomfort"|"medical"|"question"|"checkin"|"ending"|"forgotten"|"silent",clientId,clientName,messageId,logId,text,zone,exercise,data,canReply,date}]`, gênes d'abord ; `ending` : dernier jour (`startDate` + durée des phases) passé ou dans 7 jours au plus ; `medical` : avis médical demandé par le questionnaire, pas encore vu ; `forgotten` : sans date de fin et sans séance faite depuis plus de 60 jours (sinon création de la fiche), pas déjà en `silent` ; aucune ligne `ending` ni `silent` après `coachingEndedOn` ; `silent` : client actif avec des séances, sans séance depuis plus de 7 jours
- `POST /api/coach/workout-logs/{id}/pain-handled` → 204 ; la douleur notée en séance quitte la liste
- `GET /api/coach/clients/{id}/messages` → `{closed,messages:[{id,clientUuid,fromCoach,kind,exercise,body,data,read,createdAt}]}`
- `POST /api/coach/clients/{id}/messages` `{body,upTo?}` → même forme ; les demandes jusqu'à `upTo` passent en lues, sauf une gêne, qui attend `messages/read`
- `POST /api/coach/clients/{id}/messages/read` `{ids}` → 204
- `GET /api/client/messages` → `{closed,checkinDone,messages}` (`messages` vide si fermé)
- `POST /api/client/messages` `{clientUuid,kind,writtenAt,exercise?,body?,data?}` → `{status:"created"|"duplicate"|"dropped"}` ; la date gardée est `writtenAt` (30 jours en arrière au plus) ; `checkinDone` : un `checkin` écrit cette semaine (lundi, heure de Paris) ; `dropped` : écrit avant un refus santé ; 40 par heure
- `POST /api/client/messages/read` `{upTo}` → 204 ; réponses du coach vues
- E-mails neutres (ni nom, ni contenu) : au coach pour une première demande non lue et pour chaque gêne, au client pour une première réponse non lue

Coach — bibliothèque perso:
- `GET /api/coach/library` → `{exercises:[],foods:[],revision}`
- `PUT /api/coach/library` `{exercises,foods,revision?}` → remplace tout ; 409 `{message,current}` si `revision` n'est plus la bonne

Coach — modèles de programmes:
- `GET /api/coach/templates` → `[{id,name,description,level,sessions,phases,weeklySchedule,revision,updatedAt}]`
- `POST /api/coach/templates`, `PUT /api/coach/templates/{id}` (`revision` obligatoire, 409 si elle n'est plus la bonne) → le modèle enregistré
- `DELETE /api/coach/templates/{id}` → 204

Client (app Workout, auth client requise):
- `GET /api/client/program` → sous-ensemble filtré: `{client:{name},coach:{name,phone},messagesOpen,startDate,sessions:[...],phases:[...],weeklySchedule:[...],nutrition:{macros:null,meals,rules,supplements,exampleDay,exampleDayNeeds:{kcal,protein}|null,week|null},loadProgress:[...],sessionLoads:[...],measureLog:{metrics,records}|null,lastPerformances:[{exercise,performedAt,sets}],recentSessions:[{sessionId,sessionLabel,performedAt}]}` (dernières séries de chaque exercice ; nom et date des 20 dernières séances, pour ouvrir sur la séance du jour). Lecture seule ; `nutrition.macros` est toujours `null` ; `exampleDayNeeds` et `week` (`{days,dairy}`) = semaine type préparée par le coach : calories et protéines visées (sans le poids ni les réglages), plats ; `exampleDay` est toujours `null`. Les deux sont `null` ensemble pour un mineur, sans âge, sans accord santé, avec un problème de santé noté autre que `ortho`, si un aliment à éviter a été ajouté depuis la semaine (absent de `week.avoid`), avec un IMC sous 18,5 (sous 20 pour `perte`), ou si le poids s'écarte de plus de 5 kg de celui du calcul. Les aliments à éviter ne sont pas envoyés ; `nutrition.supplements` est vide pour un mineur ou avec un problème de santé noté autre que `ortho` ; `measureLog` est `null` sans accord santé, toujours vide (`metrics` et `records` vides) pour un mineur, et ne contient jamais les mesures marquées `hidden` ; le reste du dossier (santé, bilans, suivi hebdo) n'est jamais envoyé au client
- `weeklySchedule` : un jour de la semaine (« Lundi »…) sans `description` est une ligne pas encore remplie ; le front ne la montre pas au client.
- `GET /api/client/workout-logs?page=` → propre historique
- `POST /api/client/workout-logs/sync` `{logs:[{clientUuid,performedAt,sessionId?,planned?,sessionLabel,durationMinutes,sets,totalSets,totalKg,rating,painPresent,painZone,comment}, ...]}` → flush idempotent de l'outbox offline, que l'app envoie séance par séance pour qu'un refus (422) ne bloque pas les autres ; réponse `{results:[{clientUuid,status:"created"|"duplicate"}]}`

Accord sur les données de santé (auth client requise) :
- `GET /api/client/health-consent` → `{status:"pending"|"granted"|"refused",answeredAt,check:"todo"|"clear"|"medical"|"seen"|null,checkedOn}`
- `POST /api/client/health-check` `{result:"clear"|"medical"}` → même forme ; résultat du questionnaire de santé, jamais les réponses. 409 avec la même forme si `check` vaut `null` (mineur, sans accord santé, accompagnement terminé) ou `medical` : seul le coach lève un avis demandé. Redevient `todo` au bout d'un an ; effacé avec les données de santé
- `POST /api/client/health-consent` `{granted,textVersion}` → même forme ; un refus efface les données de santé et le choix `nutrition.exampleDay`, les échanges écrits, ainsi que les commentaires et les notes des séances
- Données concernées : `healthAnamnesis`, `painPoints`, `postureProtocol`, `nutritionAnamnesis`,
  `physicalTests`, `nutrition.macros`, `nutrition.exampleDayNeeds`, `nutrition.week`, `measurements`, `wellbeing`, `monthlyMetrics`, `measureLog`, `heightCm` et `weightKg` du profil, `fatigueScore` et `comment` de `weeklyTracking.weeks`, et
  `painPresent`/`painZone` des séances. Sans accord, le serveur ignore ces champs (programme, import, synchro) et garde
  ceux déjà enregistrés jusqu'à la réponse du client. Le commentaire et les notes d'une séance restent acceptés sans accord, sauf pour une séance
  faite avant un refus et envoyée après : ils sont alors retirés.
- Un accord donné sur une ancienne version du texte ne compte plus : `status` repasse à `pending`. Un refus reste un refus.
- Le profil client côté coach contient `healthConsent` (même forme). `PUT /api/coach/clients/{id}` accepte `healthCheck` : `"seen"` (avis médical montré, ignoré si aucun n'est demandé) ou `null` (reposer les questions).

Fin d'accompagnement :
- `PUT /api/coach/clients/{id}` `{coachingEndedOn:"AAAA-MM-JJ"|null,noFollowUp}` : `noFollowUp` obligatoire avec une date ; date entre 80 jours avant et un an après aujourd'hui. `null` et `false` : accompagnement repris. Le profil renvoie les deux, la liste des clients renvoie `ended`.
- À partir de cette date : échanges fermés (`closed:"ended"`), plus de photo ajoutée, programme toujours lisible.
- Ménage du jour (`App\Services\Retention`) : santé, photos et échanges effacés 3 mois après, compte entier 1 an après. `noFollowUp` (bilan sans suite) : compte entier 3 mois après.

Photos d'évolution (adultes seulement, âge connu ; ouvertes par le coach ; accord santé ET accord photos à jour) :
- Forme commune : `{closed:"age"|"coach"|"health"|"consent"|null,canAdd,consent:{status,answeredAt},hasPhotos,photos:[{id,view,takenOn}]}` ; `hasPhotos` : il en reste, même si la partie est fermée ; `photos` vide si fermé ; `canAdd` faux aussi après `coachingEndedOn`
- `GET /api/client/photos`, `GET /api/coach/clients/{id}/photos` → forme commune
- `POST /api/client/photo-consent` `{granted,textVersion,adultAlone}` → forme commune ; un refus passe toujours et efface tout ; un accord santé refusé depuis annule l'accord photos
- `POST /api/client/photos` (multipart `takenOn,view,photo`) → forme commune ; JPEG de 2 Mo et 1600 points de côté au plus, 40 par heure ; GPS et informations de l'appareil retirés ; même date et même vue : remplace ; 403 `{closed}` si fermé (`ended` : accompagnement terminé ; `full` : 150 photos)
- `GET /api/client/photos/{photo}`, `GET /api/coach/clients/{id}/photos/{photo}` → `image/jpeg`, `no-store`
- `DELETE` sur les mêmes adresses → forme commune ; toujours possible, même partie fermée
- `PUT /api/coach/clients/{id}` accepte `photos` ; `photos: false` ou un âge de mineur efface les photos. Le profil renvoie aussi `lastPhotoOn`. `GET /api/client/program` renvoie `photosOffered`.
- Effacement du fichier : suppression, retrait d'un des deux accords, effacement des données de santé, client supprimé, 24 mois après l'ajout, 3 mois après `coachingEndedOn` ou la dernière visite du client. Ménage une fois par jour au plus, après une demande de n'importe quel visiteur ; une photo expirée ne se montre jamais.

## Conventions

- Toutes les réponses JSON en camelCase (le contrat ci-dessus fait foi, pas les noms de colonnes SQL).
- Erreurs de validation Laravel standard: `422 {message, errors:{field:[...]}}`.
- `401` si token absent/invalide, `403` si mauvaise ability (coach appelant une route client ou inverse).
