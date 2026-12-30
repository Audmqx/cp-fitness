# Idées de repas (espace client)

Page `/entrainement/repas`, recettes dans `src/lib/meals.ts`. Rien n'est envoyé au serveur ni gardé sur l'appareil.

Limites voulues tant qu'un juriste n'a pas répondu :

- Catalogue général, identique pour tous. Le client choisit lui-même ; aucun lien avec sa fiche.
- Le coach ne choisit pas un catalogue pour un client, n'adapte pas une recette à une personne et ne demande pas de suivre ces repas. Il ne les vend
  pas et ne les annonce pas comme un suivi nutritionnel.
- Idées facultatives et non facturées, en plus du suivi (choix de Charles, 31/12/2026).
- Ni calories, ni macros, ni complément, ni promesse de résultat.

Ajouter une recette : l'ingrédient doit figurer dans `INGREDIENTS` avec ses allergènes (dans le doute, le signaler).
Garder la même suite de familles dans les deux semaines : les tests le contrôlent. Rien de cru (viande, poisson, œuf).
