---
name: controler-site
description: Contrôle le site CP Coaching avant une demande de mise en ligne, puis le vrai site juste après. À utiliser quand un changement du site est prêt, quand une mise en ligne vient de se terminer, ou quand Charles demande si le site marche.
---

# Contrôler le site

Ce contrôle ne met rien en ligne. Le merge sur `master` demande toujours l'accord explicite de Charles.

## Avant de demander l'accord

1. Lancer les vérifications de `CLAUDE.md` qui concernent le changement (front, serveur, ou les deux).
2. Construire et ouvrir le site en local (`npm run build`, puis `npm run preview`), puis lancer, avec l'adresse affichée :
   `node .claude/skills/controler-site/controle.cjs http://localhost:4173 --sans-api`. Arrêter l'aperçu à la fin et
   vérifier que l'adresse ne répond plus.
3. Regarder les captures. Le script ne voit pas si une page est laide, si un texte est faux ou si un bouton ne fait rien.
4. Si l'espace client ou coach change : essayer le parcours modifié avec un compte et des données fictifs, en local seulement.
5. Nouveau champ, cookie ou service externe : vérifier que `src/pages/PrivacyPage.tsx` est à jour.
6. Faire noter selon `avis-experts`, puis demander l'accord à Charles en disant ce qui change pour lui et pour ses clients.

## Après la mise en ligne

1. Attendre que le déploiement GitHub soit terminé et réussi.
2. Lancer `node .claude/skills/controler-site/controle.cjs` (vrai site par défaut) et regarder les captures.
3. Vérifier que le changement lui-même est visible, pas seulement que les pages s'ouvrent.
4. Sur le vrai site : lecture seule. Aucun compte créé, aucun formulaire envoyé, aucune connexion.
5. En cas d'échec : le dire tout de suite à Charles, avec ce que voient ses clients et la solution proposée. Revenir en arrière
   est aussi une mise en ligne : demander son accord.

## Ce que le script vérifie

Les pages publiques en 375 px et 1280 px : réponse, titre, erreurs, défilement horizontal ; puis que le serveur répond
(refus normal d'une demande sans connexion). Il ne vérifie ni la base de données, ni l'envoi des e-mails, ni les pages connectées : le dire.
Si Playwright n'est pas disponible, faire les mêmes contrôles à la main dans un navigateur et le signaler.
