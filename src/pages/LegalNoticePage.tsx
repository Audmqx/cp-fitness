import { Link } from 'react-router-dom'
import { LegalLayout, LegalSection, LegalValue } from '@/components/LegalLayout'
import { LEGAL_INFO } from '@/lib/legal-info'

export function LegalNoticePage() {
  return (
    <LegalLayout title="Mentions légales" path="/mentions-legales">
      <LegalSection title="Éditeur du site">
        <p>Le site cp-coaching.fr est édité par :</p>
        <ul>
          <li>
            <strong>Charles Pennone, entrepreneur individuel (EI)</strong>
          </li>
          <li>
            Adresse : <LegalValue value={LEGAL_INFO.address} label="adresse professionnelle" />
          </li>
          <li>
            SIRET : <LegalValue value={LEGAL_INFO.siret} label="numéro SIRET" />
          </li>
          <li>
            TVA : <LegalValue value={LEGAL_INFO.vat} label="numéro de TVA ou mention de franchise" />
          </li>
          <li>
            Téléphone : {LEGAL_INFO.phone}. Pour un rendez-vous, merci d’écrire d’abord sur WhatsApp ou par e-mail.
          </li>
          <li>
            E-mail : <a href="mailto:contact@cp-coaching.fr">contact@cp-coaching.fr</a>
          </li>
        </ul>
        <p>Directeur de la publication : Charles Pennone.</p>
      </LegalSection>

      <LegalSection title="Activité réglementée">
        <p>
          Charles Pennone exerce la profession d’éducateur sportif, réglementée par les articles L. 212-1 et suivants
          du Code du sport. Il est titulaire du BPJEPS, options haltéro-musculation et cours collectifs, obtenu en
          France.
        </p>
        <p>
          Carte professionnelle d’éducateur sportif :{' '}
          <LegalValue value={LEGAL_INFO.proCard} label="numéro de carte et autorité qui l’a délivrée" />
        </p>
      </LegalSection>

      <LegalSection title="Hébergement">
        <p>
          PlanetHoster Inc., 4416 Louis-B.-Mayer, Laval (Québec) H7P 0G1, Canada. Téléphone depuis la France :
          01 76 60 41 43. Site :{' '}
          <a href="https://www.planethoster.com" target="_blank" rel="noreferrer">
            planethoster.com
          </a>
        </p>
      </LegalSection>

      {LEGAL_INFO.mediator && (
        <LegalSection title="Médiation de la consommation">
          <p>
            En cas de litige, adressez d’abord votre réclamation par écrit à{' '}
            <a href="mailto:contact@cp-coaching.fr">contact@cp-coaching.fr</a>. Si aucun accord n’est trouvé, tout
            consommateur peut recourir gratuitement au médiateur suivant :
          </p>
          <p>{LEGAL_INFO.mediator}</p>
        </LegalSection>
      )}

      <LegalSection title="Propriété intellectuelle">
        <p>
          Sauf mention contraire, les textes, photos, vidéos, programmes et logos de ce site sont protégés par le droit
          d’auteur. Toute reproduction ou diffusion sans autorisation écrite préalable est interdite, hors exceptions
          prévues par la loi.
        </p>
      </LegalSection>

      <LegalSection title="Conseils sportifs et nutritionnels">
        <p>
          Les contenus du site, dont les recettes, sont donnés à titre d’information et ne remplacent pas l’avis d’un
          médecin. En cas de problème de santé, d’allergie, de douleur ou de grossesse, demandez un avis médical avant
          de commencer.
        </p>
      </LegalSection>

      <LegalSection title="Clients mineurs">
        <p>
          Le coaching en présentiel est ouvert aux mineurs, au cas par cas. Un parent ou représentant légal signe le
          contrat et donne son accord écrit. Un avis médical favorable est demandé avant la première séance. Le coaching
          à distance est réservé aux adultes. Aucun objectif de calories ou de poids, ni complément alimentaire, n’est
          donné à un mineur.
        </p>
      </LegalSection>

      <LegalSection title="Données personnelles">
        <p>
          L’utilisation de vos données est expliquée dans la{' '}
          <Link to="/confidentialite">politique de confidentialité</Link>.
        </p>
      </LegalSection>
    </LegalLayout>
  )
}
