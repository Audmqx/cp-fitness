---
name: avis-experts
description: Fait noter sur 10 une idée, un plan ou un travail terminé par les experts CP Coaching concernés, avec un minimum de 8/10 chacun. À utiliser avant de valider une décision ou un livrable, ou quand Charles demande l'avis des experts.
---

# Demander l'avis des experts

## Quand

- Une décision qui engage l'entreprise : offre, tarif, dépense, partenariat, formation, communication.
- Un plan avant un travail important, puis le résultat avant de le présenter comme terminé.
- Tout changement destiné au vrai site.

Pas pour les gestes intermédiaires (lire, chercher, lancer un test, corriger une faute) ni pour répondre à une question.

## Qui

Prendre seulement les experts dont le domaine est vraiment touché, un à trois en général.

| Sujet | Expert |
|---|---|
| Code, base de données, mise en ligne | `expert-developpement` |
| Données clients, santé, connexion, outil externe | `expert-securite-donnees` |
| Contrat, conditions de vente, pages légales, promesses | `expert-juridique` |
| Entraînement, nutrition, compétences du coach | `expert-coaching` |
| Écran, parcours, document visible | `expert-experience` |
| Site vitrine, réseaux sociaux, recherche de clients | `expert-marketing` |
| Idée, script ou montage vidéo | `expert-video` |
| Offres, tarifs, charges, dépenses, organisation | `expert-gestion` |

## Comment

1. Lancer les experts en parallèle, chacun avec : la demande exacte de Charles, ce qui est proposé, les fichiers ou
   captures à regarder (chemins complets), les contrôles déjà faits, et le contenu
   du `git diff` si un fichier existant change (les experts sans terminal ne peuvent pas le lire). Ne pas annoncer la note
   espérée ni l'avis des autres.
   Ne jamais transmettre de donnée réelle de client.
   Si `expert-coaching` signale qu'il n'a pas les outils PubMed, faire la recherche soi-même et lui joindre les résumés et les liens DOI.
   Si l'expert n'est pas trouvé par son nom, lancer un agent `general-purpose` avec cette consigne en tête : « Lis
   `.claude/agents/<expert>.md` et `.claude/skills/grille-notation/SKILL.md` (chemins complets), puis respecte-les
   strictement. Aucun fichier modifié, aucun autre agent lancé. »
2. **Validé si chaque expert consulté donne au moins 8/10.** La plus basse note décide, jamais la moyenne.
3. Sous 8 : corriger, puis redemander l'avis de cet expert et de ceux que la correction concerne. Deux nouveaux passages au maximum.
4. Toujours sous 8, avis contraires ou « Note impossible » : s'arrêter et poser à Charles une question claire, avec une recommandation.
   Ne pas changer d'expert ni reformuler pour obtenir une meilleure note.
5. Si un expert n'a pas pu être lancé ou s'est arrêté avant sa note, le dire : ce n'est pas une validation. Ne jamais écrire une note à sa place.

## Ce qu'on dit à Charles

Une ligne par expert : note, raison principale, ce qui a changé depuis le premier passage. Signaler ce qui n'a pas pu être vérifié.

## Limites

- Les experts sont des IA proches les unes des autres : elles peuvent se tromper ensemble. Une bonne note signale moins
  d'erreurs probables, pas une garantie. Pour un enjeu juridique, fiscal ou de santé, recommander un vrai professionnel.
- Une note ne remplace jamais l'accord explicite de Charles, en particulier pour un push ou un merge sur `master`,
  une dépense ou un message envoyé à quelqu'un.
