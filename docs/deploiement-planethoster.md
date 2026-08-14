# Déploiement — cp-coaching.fr

Voir `docs/superpowers/specs/2026-08-14-production-deployment-design.md` pour l'architecture
retenue (domaine unique, déploiement CI-only via GitHub Actions) et
`docs/superpowers/plans/2026-08-14-production-deployment.md` pour la procédure détaillée.

Lovable n'est plus utilisé pour ce projet.

## 3. Migration des dossiers clients existants

1. Dans l'ancienne app (`legacy/CP_Coaching_Premium_V15.html`, utilisable en local le temps de la
   bascule), pour chaque dossier client: bouton **Exporter** → récupère le JSON.
2. `POST https://api.votredomaine.com/api/coach/clients/import` (authentifié en coach) avec ce
   JSON en corps de requête — crée le client + son programme dans la nouvelle base.
3. Vérifier dans `/admin` que chaque client importé a les bonnes données, puis "Renvoyer
   l'invitation" pour générer son lien d'activation permanent — envoyé automatiquement par email
   si le client a une adresse renseignée (sinon, le lien reste affiché à copier/partager
   manuellement, comme avant).
4. Une fois tous les dossiers migrés et vérifiés, retirer `legacy/CP_Coaching_Premium_V15.html`
   de toute distribution active (le garder en référence dans le repo suffit).

## 4. Sauvegardes

- Activer les sauvegardes automatiques PostgreSQL de Planethoster (cPanel → Backup), ou un cron
  `pg_dump` quotidien vers un stockage externe.
- `backend/storage/app/public/logos` (logos coach) à inclure dans la sauvegarde de fichiers.
