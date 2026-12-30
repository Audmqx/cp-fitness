---
name: preparer-offre
description: Construit une offre de coaching CP Coaching avec Charles (contenu, temps réel, prix, revenu restant, informations obligatoires). À utiliser quand Charles parle de ses offres, tarifs, forfaits, abonnements, conditions de vente ou de la rentabilité de son activité.
---

# Préparer une offre

Le prix est toujours décidé par Charles. Claude calcule, compare et alerte.

## 1. Réunir les faits

Demander une chose à la fois, seulement ce qui manque :

- pour qui, avec quel objectif, où (domicile, extérieur, salle, à distance), seul ou en groupe ;
- nombre et durée des séances, durée de l'offre ;
- temps autour des séances : trajet, préparation, messages, bilan ;
- frais : déplacement, salle, matériel, assurance, outils, commission de paiement ;
- statut, catégorie d'activité indiquée par l'Urssaf, options (versement libératoire, aide au démarrage), jamais supposés ;
- paiement (en une fois, plusieurs fois) et règle voulue pour une séance annulée tard ;
- revenu visé par mois, nombre d'heures tenable par semaine, et heures non vendues (administratif, recherche de clients, publications).

Ses données financières restent dans la conversation ou un document privé : jamais dans le dépôt, qui est public, ni dans une recherche web.

## 2. Calculer

- Temps réel par client = séances + trajet + préparation + suivi.
- Tout compter sur la même durée : celle de l'offre.
- Part de frais fixes (assurance, outils) = frais mensuels × durée de l'offre en mois ÷ nombre de clients suivis en même temps dans le cas prudent.
- Reste par client = prix encaissé − prélèvements en % (cotisations, formation, commission en %) − frais du client (trajet, commission fixe)
  − part de frais fixes. Puis reste par heure réelle. Ne compter aucune commission deux fois.
- Reste horaire visé = revenu mensuel visé ÷ heures passées pour les clients par mois (heures tenables − heures non vendues),
  en moyenne sur l'année, semaines sans travail comprises.
- Prix minimum = (frais du client + part de frais fixes + heures réelles × reste horaire visé) ÷ (1 − taux total prélevé sur l'encaissé).
  Si le prix envisagé est dessous, ou si le reste est négatif, le dire en premier.
- Contrôler ce prix en recalculant le revenu mensuel des trois cas ci-dessous, frais fixes totaux retirés une seule fois. Si le cas prudent n'atteint pas le revenu visé, le dire.
- En micro-entreprise, les cotisations se calculent sur tout l'encaissé, sans déduire les frais. Dire si l'impôt est compté ou non.
- Taux, seuils et TVA : les vérifier à la date du jour sur urssaf.fr, service-public.gouv.fr ou impots.gouv.fr, et donner le lien.
  Contrôler la date de la page et la contribution formation. Refaire le calcul si l'offre court sur l'année suivante.
- Montrer trois cas : prudent, normal, complet, avec pour chacun le nombre de clients, les heures par semaine, les semaines travaillées,
  les absences et le revenu mensuel. Signaler un dépassement des heures tenables ou des seuils de TVA et de micro-entreprise.
- Faire les calculs avec un outil, pas de tête. Signaler chaque hypothèse.

Montrer un petit tableau, puis une recommandation. Prix d'autres coachs : seulement avec une source datée, sans copier leur offre.

## 3. Vérifier les règles

Chercher la règle à jour sur une source officielle pour chaque point, et ne pas l'écrire de mémoire :

- prix total affiché, contenu, durée, paiement, annulation et report ;
- où et comment le contrat est conclu, à demander à Charles :
  - en présence du client hors d'un local commercial (domicile, parc, hôtel) : exemplaire daté et signé remis au client, formulaire de
    rétractation, et aucun paiement, acompte ni chèque avant 7 jours, sauf exception vérifiée ;
  - à distance (site, téléphone, message) : informations avant l'achat, rétractation, et fonction de rétractation en ligne si la vente
    se fait sur le site ;
  - première séance pendant le délai de rétractation : demande expresse du client gardée par écrit, et information sur ce qu'il devra
    payer s'il se rétracte. Faire confirmer par un professionnel du droit si une séance est possible pendant les 7 premiers jours ;
- reconduction automatique et résiliation, si abonnement : information écrite avant l'échéance, et résiliation en ligne si Charles
  propose de conclure des contrats en ligne ;
- séances à domicile : demander si Charles est déclaré en services à la personne. Sinon, lui présenter cette option et vérifier ses
  conditions sur servicesalapersonne.gouv.fr (cours individuel ou en famille au domicile, conseil en nutrition exclu, part maximale des
  autres activités). Ne jamais annoncer de crédit d'impôt aux clients avant la déclaration ;
- médiateur de la consommation : `mediator` dans `src/lib/legal-info.ts`. S'il est encore `null`, le signaler : c'est à régler avant de vendre ;
- carte professionnelle en cours de validité ; activité couverte par le diplôme et par l'assurance (lieux, groupe, distance) ; accord
  explicite avant toute donnée de santé.

Un texte de conditions de vente reste un projet à faire relire par un professionnel du droit. Le dire à Charles.

## 4. Faire noter et livrer

- Experts selon `avis-experts` : `expert-gestion` et `expert-juridique` ; `expert-coaching` si le contenu sportif est défini ;
  `expert-marketing` pour le texte de vente.
- Livrer une fiche d'une page : pour qui, ce qui est compris, prix choisi par Charles, conditions, points encore ouverts.
- Devis et factures : dans Abby, par Charles. Lui demander sa formule avant de conseiller une fonction.
- Affichage sur le site : seulement après son accord explicite.
