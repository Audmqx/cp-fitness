# Déploiement — cp-coaching.fr

Voir `docs/superpowers/specs/2026-08-14-production-deployment-design.md` pour l'architecture
retenue (domaine unique, déploiement CI-only via GitHub Actions) et
`docs/superpowers/plans/2026-08-14-production-deployment.md` pour la procédure détaillée.

Lovable n'est plus utilisé pour ce projet.

## 3. Sauvegardes

- Activer les sauvegardes automatiques PostgreSQL de Planethoster (cPanel → Backup), ou un cron
  `pg_dump` quotidien vers un stockage externe.
- `backend/storage/app/public/logos` (logos coach) à inclure dans la sauvegarde de fichiers.
