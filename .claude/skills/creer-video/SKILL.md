---
name: creer-video
description: Prépare une vidéo courte pour les réseaux sociaux de CP Coaching, de l'idée au montage simple. À utiliser quand Charles demande une idée de Reel, un script, un plan de tournage, une légende ou le montage de ses vidéos.
---

# Créer une vidéo pour CP Coaching

## Qui fait quoi

- **Claude** : idées, script, liste des plans à filmer, textes à l'écran, légende, et montage simple avec `ffmpeg`
  (couper, assembler, recadrer en vertical, éclaircir, ajouter des textes, régler le volume).
- **Charles** : filmer, parler, choisir la musique, valider, publier.
- **Application Edits (Instagram, gratuite)** : sous-titres automatiques de la voix, musique, effets, retouches au doigt.
  Claude n'entend pas la voix : sans le texte exact fourni par Charles, ne pas inventer de sous-titres.

## Étapes

1. Demander seulement ce qui manque : le sujet et le client visé. Proposer trois idées au plus, une recommandée.
2. Écrire le script : accroche de deux secondes, une idée, une action finale. 15 à 30 secondes en général.
3. Donner la liste des plans, un par ligne : quoi filmer, cadrage, durée. Rappeler : téléphone vertical, lumière de face,
   personne d'autre à l'image.
4. Monter les vidéos envoyées par Charles. Travailler sur une copie hors du dépôt, sortie en 1080 x 1920, 30 images par
   seconde, MP4 H.264. Garder les textes au centre, loin du haut, du bas et du bord droit.
   Regarder d'abord toute la vidéo d'origine en images : écarter les plans avec des passants, des marques ou un ancien texte
   incrusté. Si `ffmpeg` manque, le dire et donner à Charles la marche à suivre dans Edits.
   Regarder des images extraites du résultat avant de le montrer.
5. Livrer sans musique, ou avec le son d'origine si Charles en a les droits. Lui indiquer d'ajouter une musique autorisée
   pour un usage professionnel.
6. Faire noter par `expert-video` selon `avis-experts`, plus `expert-coaching` si un exercice est expliqué et
   `expert-juridique` si une promesse, un client ou un avis apparaît.
7. Donner la vidéo et la légende à Charles. C'est lui qui publie, sauf demande explicite de sa part.

## Règles

- Le dépôt est public : aucune vidéo, photo ou script privé dans git.
- Pas de tarif, avis, résultat ou diplôme inventé. Accord écrit de toute personne reconnaissable.
- Ne pas créer ni transformer par IA le visage, le corps ou la voix d'une personne réelle.
