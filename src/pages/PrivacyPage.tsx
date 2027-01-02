import { LegalLayout, LegalSection, LegalValue } from '@/components/LegalLayout'
import { LEGAL_INFO } from '@/lib/legal-info'

export function PrivacyPage() {
  return (
    <LegalLayout title="Politique de confidentialité" path="/confidentialite">
      <LegalSection title="Qui est responsable de vos données ?">
        <p>
          Charles Pennone, entrepreneur individuel, <LegalValue value={LEGAL_INFO.address} label="adresse professionnelle" />.
          Pour toute question : <a href="mailto:contact@cp-coaching.fr">contact@cp-coaching.fr</a>.
        </p>
      </LegalSection>

      <LegalSection title="Quelles données, et pourquoi ?">
        <ul>
          <li>
            <strong>Vous prenez contact</strong> (WhatsApp, message Instagram ou e-mail, puis appel pour le bilan) : vos coordonnées et votre
            message (situation de départ, formule souhaitée, objectif, rythme, date de début souhaitée, ville, disponibilités) servent à vous répondre, à fixer le rendez-vous et à préparer un éventuel accompagnement. Base légale : mesures prises à votre
            demande avant un contrat. Pour parler de votre santé pendant cet appel, Charles vous envoie d’abord un lien :
            vous créez votre espace client et vous acceptez ou refusez l’utilisation de vos données de santé. Rien n’est
            noté sur votre santé avant votre accord explicite. Ouvrir cet espace ne vous engage pas à devenir client.
          </li>
          <li>
            <strong>Vous êtes client</strong> : nom, e-mail, téléphone, sexe, âge, niveau, activité au travail, au sport et au quotidien, objectifs,
            programmes (date de début, séances, planning, phases, idées de repas), séances réalisées (avec ce qui était prévu ce jour-là), charges, notes et commentaires. Ces données servent à créer votre compte, à
            vous en rendre l’accès en cas de mot de passe oublié, à vous prévenir par e-mail si votre mot de passe change, à construire votre programme et à suivre vos progrès. Base légale : exécution du contrat.
          </li>
          <li>
            <strong>Vous choisissez le programme avec suivi</strong> : vos messages, par WhatsApp ou par
            e-mail, servent à suivre votre entraînement. Les vidéos d’exercices que vous décidez d’envoyer servent
            seulement à corriger vos mouvements. Filmez-vous seul, sans autre personne visible, et ne parlez ni de
            douleur ni de blessure dans la vidéo ou le message : utilisez votre espace client. Vos vidéos ne
            sont jamais publiées sans votre accord écrit. Base légale : exécution du contrat.
          </li>
          <li>
            <strong>Vous demandez un devis pour une entreprise</strong> : vos coordonnées professionnelles et votre
            besoin (lieu, participants, horaires) servent à vous répondre. Base légale : intérêt légitime à répondre aux
            demandes reçues.
          </li>
          <li>
            <strong>Facturation</strong> : identité, prestations et montants. Base légale : obligations comptables et
            fiscales.
          </li>
          <li>
            <strong>Fonctionnement et sécurité du site</strong> : adresse IP, type de navigateur et journaux
            techniques. Base légale : intérêt légitime à protéger le site.
          </li>
        </ul>
        <p>
          Les informations nécessaires au contrat et à la facturation sont obligatoires : sans elles,
          l’accompagnement ne peut pas être mis en place. Les autres sont facultatives.
        </p>
      </LegalSection>

      <LegalSection title="Données de santé">
        <p>
          Pour adapter les séances et les repères alimentaires, limiter les risques et vous montrer votre progression, il peut vous être demandé vos antécédents, blessures,
          douleurs, traitements, allergies, votre consommation de tabac ou d’alcool, et des observations sur votre
          posture. Il peut aussi vous être demandé votre poids, votre taille, vos mensurations (taille, hanches, poitrine, bras, cuisses…), votre masse grasse, des tests physiques et cardio, des mesures de suivi,
          votre sommeil, votre énergie, votre fatigue ou votre ressenti. Ce que vous écrivez à votre coach dans l’espace client (question, gêne, point de la semaine) et ses réponses peuvent aussi parler de votre santé : ces échanges demandent le même accord et sont réservés aux adultes. Un e-mail prévient qu’un message attend, sans nom ni contenu. Votre coach voit une estimation de vos besoins en calories, protéines et eau, calculée avec votre poids, votre taille, votre âge, votre sexe et votre activité. Avant de créer votre semaine type de repas, il vous demande si une grossesse, un allaitement, un trouble alimentaire (même passé), une allergie grave, une maladie ou un traitement s’y oppose. Cette réponse n’est pas enregistrée. Votre semaine type est gardée dans votre dossier avec le poids, la taille, l’activité, les protéines par kilo, les calories et les protéines par jour utilisés. Vous pouvez aussi indiquer des aliments à éviter, sans dire pourquoi : certains choix (le porc, par exemple) peuvent laisser deviner une religion ou une conviction. Ils servent seulement à choisir vos plats et vos conseils alimentaires. Ces données sont sensibles : elles ne sont utilisées qu’avec votre{' '}
          <strong>consentement explicite</strong> (article 9 du RGPD), demandé dans votre espace client.
        </p>
        <p>
          <strong>Questionnaire de santé</strong> (adultes, avant la première séance puis une fois par an) : 9 questions par oui ou non
          disent si un avis médical est utile avant de commencer. Vos réponses restent sur votre écran : elles ne sont ni envoyées, ni
          gardées. Sont enregistrés seulement le fait que le questionnaire est rempli, sa date, et si un avis médical est demandé puis
          montré. L’avis de votre médecin vous est rendu, sans copie.
        </p>
        <p>
          <strong>Photos d’évolution</strong> (facultatif, adultes seulement, si votre coach ouvre cette partie avec vous) : vous
          pouvez ajouter des photos de votre corps (face, profil, dos) avec leur date, pour comparer votre évolution et aider votre
          coach à adapter votre programme. Elles peuvent révéler des informations sur votre santé : elles demandent votre accord
          santé et un second accord explicite, propre aux photos (article 9 du RGPD). Refuser ne change rien à votre
          accompagnement. Elles sont vues par vous et Charles Pennone ; l’hébergeur et le prestataire de maintenance n’y ont accès
          que si c’est techniquement nécessaire. Les fichiers sont chiffrés, et la position GPS et les informations de l’appareil sont retirées.
          Elles ne sont ni publiées, ni analysées automatiquement, ni gardées hors ligne par le site. Vous pouvez en supprimer une,
          ou retirer votre accord et tout effacer, à tout moment dans « Mes photos d’évolution ».
        </p>
        <p>
          Vous pouvez refuser ou retirer votre consentement à tout moment dans votre espace client, page « Mes données
          de santé », ou par simple message. Ces données sont alors effacées de votre espace (et après 30 jours environ des copies de sécurité), ainsi que vos photos d’évolution, vos échanges écrits, les commentaires et les notes de vos séances, car ils ont pu parler de votre santé.
          Si le texte de l’accord change, la question vous est posée de nouveau. La date de vos réponses est conservée
          comme preuve, tant que votre compte existe. Selon les
          informations manquantes, certains exercices ou l’accompagnement lui-même pourront ne pas être proposés, pour
          votre sécurité.
        </p>
      </LegalSection>

      <LegalSection title="Clients de moins de 18 ans">
        <p>
          Un parent donne son accord écrit sur papier avant l’ouverture de l’espace client. Ce papier contient l’identité
          et les coordonnées du jeune, du ou des parents et de la personne à prévenir. Il sert à organiser les séances, à
          prévenir en cas d’urgence et à garder la preuve de l’accord (intérêt légitime). Il est conservé hors du site,
          pendant l’accompagnement puis 1 an, ou plus longtemps en cas d’accident ou de litige.
        </p>
        <p>
          Les données de santé ne sont notées que si le jeune et son parent sont d’accord tous les deux ; chacun peut
          changer d’avis à tout moment. Pour un mineur, seuls les blessures, les douleurs, les allergies et la fatigue peuvent être notés. L’avis médical est montré puis rendu : il n’est ni copié, ni enregistré. Aucune
          estimation de calories n’est calculée pour un mineur.
        </p>
      </LegalSection>

      <LegalSection title="Combien de temps sont-elles conservées ?">
        <ul>
          <li>Messages et e-mails d’une demande de contact ou de devis sans suite : 3 ans maximum après le dernier échange.</li>
          <li>
            Espace ouvert pour le bilan, sans suite de votre part : supprimé en entier, données de santé comprises,
            3 mois après l’appel, ou dès que vous le demandez.
          </li>
          <li>
            Programme avec suivi : les vidéos sont effacées après la correction, au plus tard sous 7 jours, copies du
            téléphone et de la messagerie comprises ; les autres messages, 12 mois au plus.
          </li>
          <li>Compte client, programmes et suivi : pendant l’accompagnement, puis 1 an.</li>
          <li>
            Données de santé : pendant l’accompagnement, puis 3 mois, ou jusqu’au retrait de votre consentement.
          </li>
          <li>
            Photos d’évolution : 24 mois au plus après leur ajout. Toutes sont effacées plus tôt : 3 mois après la fin de votre
            accompagnement, ou après 3 mois sans visite de votre espace (si cette partie est ouverte, la date de votre dernière visite est notée pour cela).
            Une copie chiffrée peut rester un temps dans les sauvegardes de l’hébergeur ; elle n’est pas utilisée pour votre suivi.
          </li>
          <li>Échanges écrits dans l’espace client : 12 mois au plus, et jamais plus longtemps que les données de santé.</li>
          <li>Factures et pièces comptables : 10 ans.</li>
          <li>
            Copies de sécurité : avant chaque mise à jour du site, la base de données est copiée sur le même serveur, hors du site
            public. Ces copies servent seulement à réparer une panne et sont effacées après 30 jours. Des données supprimées peuvent donc y rester jusqu’à 30 jours de plus.
          </li>
        </ul>
        <p>
          Charles note la date de fin de votre accompagnement, ou de l’appel sans suite. L’effacement est ensuite automatique. Il se fait lors d’un
          ménage lancé par les visites du site, une fois par jour au plus : en général dans les jours qui suivent la fin du délai.
        </p>
      </LegalSection>

      <LegalSection title="Qui peut y accéder ?">
        <p>Vos données ne sont ni vendues, ni louées. Y ont accès, seulement dans la mesure nécessaire :</p>
        <ul>
          <li>Charles Pennone ;</li>
          <li>PlanetHoster, qui héberge le site, la base de données et les e-mails ;</li>
          <li>le prestataire technique chargé de la maintenance du site ;</li>
          <li>Abby, le logiciel de facturation, et l’administration, pour les obligations légales ;</li>
          <li>
            WhatsApp (groupe Meta), uniquement si vous choisissez ce moyen de contact ou de suivi. Le site prépare votre
            message sur votre appareil, sans l’enregistrer ni le recevoir, puis le bouton ouvre WhatsApp avec ce message : rien n’est transmis à WhatsApp avant votre clic. À ce moment-là,
            WhatsApp reçoit votre adresse IP et le message préparé ; Charles, lui, ne reçoit rien tant que vous
            n’avez pas envoyé le message. Il voit ensuite votre numéro et votre nom de profil. WhatsApp traite aussi
            des données pour son propre compte, selon ses règles. Évitez d’y envoyer des informations de santé. Vous
            pouvez écrire par e-mail à la place.
          </li>
          <li>
            Instagram (groupe Meta), uniquement si vous choisissez ce moyen de contact. Évitez d’y envoyer des
            informations de santé.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="Où sont-elles hébergées ?">
        <p>
          Localisation du serveur : <LegalValue value={LEGAL_INFO.serverLocation} label="pays du serveur PlanetHoster" />.
        </p>
        <p>
          PlanetHoster est une société canadienne. Le Canada bénéficie, pour les organisations commerciales, d’une
          décision d’adéquation de la Commission européenne. WhatsApp et Instagram peuvent traiter des données hors de
          l’Union européenne, selon leurs propres politiques.
        </p>
      </LegalSection>

      <LegalSection title="Cookies et stockage sur votre appareil">
        <p>Ce site n’utilise ni publicité, ni outil de mesure d’audience. Il utilise seulement :</p>
        <ul>
          <li>deux cookies techniques de session et de sécurité, valables 2 heures ;</li>
          <li>
            pour les clients connectés, un identifiant de connexion (la connexion se ferme après 90 jours sans visite), votre numéro de client, votre réponse sur les données de santé, le programme (séances,
            planning, phases, nutrition, dont les calories et protéines visées qui servent à calculer les quantités de votre semaine type, progression avec vos mesures, vos tests, votre ressenti et vos charges, dernières séances réalisées), la séance en cours, les séances et les messages pas encore envoyés (celui que vous êtes en train d’écrire reste dans l’onglet du navigateur jusqu’à l’envoi, la déconnexion ou la fermeture de l’onglet), avec le
            commentaire et, si vous avez donné votre accord, la douleur que vous y avez notés. Ils sont gardés sur
            l’appareil pour un usage sans réseau et effacés quand vous vous déconnectez. Si votre connexion est coupée
            sans déconnexion, votre réponse sur les données de santé est retirée aussitôt. Le reste demeure sur
            l’appareil, sans être montré à un autre client qui s’y connecterait, et est effacé à la première ouverture
            du site après 30 jours. Seules vos séances en attente d’envoi sont gardées plus longtemps : tant que vous
            êtes connecté, puis 30 jours après la coupure pour vous laisser le temps de vous reconnecter
            (la date de la coupure est notée avec votre numéro de client). Sans « Rester connecté », fermer le navigateur
            ferme la connexion : votre réponse est alors retirée à la prochaine ouverture du site et les séances en
            attente sont effacées 30 jours après leur date ;
          </li>
          <li>si vous fermez l’aide à l’installation ou installez l’application, une marque sur l’appareil pour ne plus la montrer ;</li>
          <li>des fichiers du site mis en cache pour l’afficher plus vite.</li>
        </ul>
        <p>Ces éléments sont nécessaires au service et ne demandent pas de consentement.</p>
        <p>
          <strong>Vidéos Instagram :</strong> sur la page des recettes, elles ne se chargent que si vous cliquez sur
          « Afficher les vidéos ». Instagram (groupe Meta) peut alors déposer ses propres cookies et recevoir votre
          adresse IP. Votre choix n’est pas enregistré : rechargez la page pour revenir en arrière.
        </p>
        <p>
          <strong>Vidéos d’exercices :</strong> dans l’espace client, « Voir la vidéo » affiche la vidéo dans la page
          (YouTube, groupe Google, ou Vimeo) ou ouvre dans un autre onglet le site qui l’héberge. Rien n’est chargé depuis ce site
          avant votre clic. Il reçoit alors votre adresse IP, peut déposer ses propres cookies et applique ses propres
          règles. Votre choix n’est pas enregistré.
        </p>
      </LegalSection>

      <LegalSection title="Vos droits">
        <p>
          Vous pouvez demander l’accès à vos données, leur rectification, leur effacement, leur portabilité ou la
          limitation de leur utilisation, vous opposer à certains usages et définir des consignes sur leur sort après
          votre décès. Écrivez à <a href="mailto:contact@cp-coaching.fr">contact@cp-coaching.fr</a> : une réponse vous
          sera donnée sous un mois.
        </p>
        <p>
          Si la réponse ne vous convient pas, vous pouvez adresser une réclamation à la{' '}
          <a href="https://www.cnil.fr/fr/plaintes" target="_blank" rel="noreferrer">
            CNIL
          </a>
          .
        </p>
      </LegalSection>

      <LegalSection title="Décisions automatisées">
        <p>
          Aucune décision produisant des effets importants pour vous n’est prise de façon entièrement automatique. Les
          calculs du site (calories, charges) sont des aides que votre coach vérifie et adapte. À partir de vos séances et,
          avec votre accord, des gênes, de la fatigue et de la difficulté que vous signalez, le site lui propose aussi de garder, d’augmenter ou d’alléger vos
          charges et vos répétitions : c’est lui qui décide. Vous pouvez lui demander une explication ou contester un choix.
        </p>
      </LegalSection>
    </LegalLayout>
  )
}
