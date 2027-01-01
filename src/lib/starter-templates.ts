import type { ProgramBlock, ProgramExerciseRow, ProgramSession } from '@/api/coachApi'
import { EXERCISE_CATALOG } from './exercise-catalog.ts'
import { rowFromLibrary } from './library.ts'
import type { TemplateContent } from './templates.ts'

/**
 * Six points de départ pour un adulte en bonne santé, à adapter à chaque personne. Aucune charge : elle se choisit
 * avec le client. Les exercices viennent tous du catalogue.
 */

type Line = [name: string, changes?: Partial<Pick<ProgramExerciseRow, 'sets' | 'reps' | 'rir' | 'rest'>>]

const WARM_UP: Line = ['Échauffement général']
const BLUE = '#2563eb'
const GREEN = '#16a34a'

function row([name, changes]: Line): ProgramExerciseRow {
  const exercise = EXERCISE_CATALOG.find((item) => item.name === name)
  if (!exercise) throw new Error(`Exercice absent du catalogue : ${name}`)
  return { ...rowFromLibrary(exercise), ...changes }
}

const block = (title: string, lines: Line[]): ProgramBlock => ({ title, isText: false, rows: lines.map(row) })

function session(id: string, label: string, subtitle: string, warmUp: Line[], main: Line[], calm: Line[]): ProgramSession {
  return {
    id,
    label,
    subtitle,
    blocks: [block('Échauffement', [WARM_UP, ...warmUp]), block('Séance', main), ...(calm.length > 0 ? [block('Retour au calme', calm)] : [])],
  }
}

function week(days: string[], sessions: ProgramSession[]): TemplateContent['weeklySchedule'] {
  return days.map((day, index) => ({ day, description: sessions[index].label, sessionId: sessions[index].id, color: index % 2 ? GREEN : BLUE }))
}

function template(name: string, level: string, description: string, days: string[], sessions: ProgramSession[], phases: TemplateContent['phases']): TemplateContent {
  return { name, level, description, sessions, phases, weeklySchedule: week(days, sessions) }
}

const phase = (label: string, weeks: number, description: string, intensityPct: number, color = BLUE) => ({ label, weeks, description, intensityPct, color })

const BEGINNER_PHASES = [
  phase('Apprendre les gestes', 2, 'Charges légères, gestes lents et propres.', 55),
  phase('Progresser', 4, 'Quand toutes les répétitions sont faites proprement, augmenter un peu la charge.', 65, GREEN),
]

/** Séries un peu moins nombreuses et plus loin de l'effort maximal pour commencer. */
const easy = { sets: '2', rir: '3' }

export const STARTER_TEMPLATES: TemplateContent[] = [
  template(
    'Débutant, 2 jours',
    'Débutant',
    'Tout le corps, deux fois par semaine, avec haltères et machines simples.',
    ['Lundi', 'Jeudi'],
    [
      session('1', 'Corps entier 1', 'Jambes, poussée, tirage', [['Mobilité cheville au mur', { sets: '1' }]], [
        ['Squat gobelet', easy],
        ['Développé couché machine', easy],
        ['Tirage horizontal câble', easy],
        ['Pont fessier', easy],
        ['Gainage dynamique (Dead bug)', { sets: '2' }],
      ], [['Étirement pectoraux au mur', { sets: '1' }]]),
      session('2', 'Corps entier 2', 'Hanches, dos, épaules', [['Chat-vache', { sets: '1' }]], [
        ['Presse à cuisses', easy],
        ['Tirage vertical poitrine', easy],
        ['SDT roumain haltères', easy],
        ['Développé militaire haltères', easy],
        ['Planche sur les genoux', { sets: '2' }],
      ], [['Étirement ischio-jambiers', { sets: '1' }]]),
    ],
    BEGINNER_PHASES,
  ),
  template(
    'Débutant, 3 jours',
    'Débutant',
    'Tout le corps, trois fois par semaine, en salle avec haltères, poulie et presse. Un jour de repos entre les séances.',
    ['Lundi', 'Mercredi', 'Vendredi'],
    [
      session('1', 'Corps entier 1', 'Squat et poussée', [['Mobilité cheville au mur', { sets: '1' }]], [
        ['Squat gobelet', easy],
        ['Développé couché haltères', easy],
        ['Tirage horizontal câble', easy],
        ['Gainage dynamique (Dead bug)', { sets: '2' }],
      ], [['Étirement pectoraux au mur', { sets: '1' }]]),
      session('2', 'Corps entier 2', 'Hanches et dos', [['Chat-vache', { sets: '1' }]], [
        ['SDT roumain haltères', easy],
        ['Tirage vertical poitrine', easy],
        ['Montée sur banc', easy],
        ['Planche sur les genoux', { sets: '2' }],
      ], [['Étirement ischio-jambiers', { sets: '1' }]]),
      session('3', 'Corps entier 3', 'Jambes et épaules', [['Mobilité hanches 90/90', { sets: '1' }]], [
        ['Presse à cuisses', easy],
        ['Développé militaire haltères', easy],
        ['Rowing haltère un bras', easy],
        ['Pont fessier', easy],
        ['Bird dog', { sets: '2' }],
      ], [['Étirement fléchisseurs de hanche', { sets: '1' }]]),
    ],
    BEGINNER_PHASES,
  ),
  template(
    'Maison, sans matériel',
    'Débutant',
    'Trois séances au poids du corps. Il faut seulement un mur, une chaise stable et un peu de place. Sans matériel, le dos travaille peu en tirage : ajouter un tirage à l’élastique dès que possible.',
    ['Lundi', 'Mercredi', 'Vendredi'],
    [
      session('1', 'Maison 1', 'Jambes et poussée', [['Mobilité cheville au mur', { sets: '1' }]], [
        ['Squat au poids du corps', easy],
        ['Pompes mains surélevées', easy],
        ['Pont fessier', easy],
        ['Planche ventrale', { sets: '2', reps: '20 s' }],
      ], [['Étirement pectoraux au mur', { sets: '1' }]]),
      session('2', 'Maison 2', 'Une jambe après l’autre et dos', [['Chat-vache', { sets: '1' }]], [
        ['Fente statique', easy],
        ['Superman au sol', { sets: '2' }],
        ['Extension mollets une jambe', easy],
        ['Gainage dynamique (Dead bug)', { sets: '2' }],
      ], [['Étirement mollets au mur', { sets: '1' }]]),
      session('3', 'Maison 3', 'Corps entier', [['Mobilité hanches 90/90', { sets: '1' }]], [
        ['Fentes arrière', easy],
        ['Pompes sur les genoux', easy],
        ['Pont fessier une jambe', easy],
        ['Bird dog', { sets: '2' }],
        ['Chaise contre un mur', { sets: '2' }],
      ], [['Étirement fléchisseurs de hanche', { sets: '1' }]]),
    ],
    [
      phase('Apprendre les gestes', 2, 'Gestes lents, amplitude confortable.', 55),
      phase('Progresser', 4, 'Passer à trois séries, ajouter une ou deux répétitions, puis choisir une version plus difficile.', 65, GREEN),
    ],
  ),
  template(
    'Salle, 3 jours',
    'Intermédiaire',
    'Haut, bas, puis corps entier, pour une personne déjà à l’aise avec les mouvements de base.',
    ['Lundi', 'Mercredi', 'Vendredi'],
    [
      session('1', 'Haut du corps', 'Poussée et tirage', [["Glissés d'épaules au mur", { sets: '1' }]], [
        ['Développé couché haltères'],
        ['Rowing haltères poitrine appuyée'],
        ['Développé militaire haltères'],
        ['Tirage vertical poitrine'],
        ['Élévations latérales', { sets: '2', rir: '2' }],
        ['Curl haltères alternés', { sets: '2' }],
        ['Extension triceps poulie haute', { sets: '2' }],
      ], []),
      session('2', 'Bas du corps', 'Cuisses, fessiers, gainage', [['Mobilité cheville au mur', { sets: '1' }]], [
        ['Squat barre (back squat)', { sets: '3', reps: '6–8', rir: '3' }],
        ['SDT roumain haltères'],
        ['Fentes marchées', { sets: '2' }],
        ['Leg curl assis machine'],
        ['Extension mollets debout', { sets: '3', rir: '2' }],
        ['Pallof press', { sets: '2' }],
      ], []),
      session('3', 'Corps entier', 'Rappel de toute la semaine', [['Mobilité hanches 90/90', { sets: '1' }]], [
        ['Presse à cuisses', { sets: '3' }],
        ['Développé incliné haltères'],
        ['Tirage horizontal câble'],
        ['Hip thrust haltère'],
        ['Face pull câble', { sets: '2' }],
        ['Planche latérale'],
      ], []),
    ],
    [
      phase('Reprendre ses repères', 1, 'Charges connues, sans chercher à progresser.', 65),
      phase('Progresser', 4, 'Augmenter un peu la charge quand le haut de la fourchette est atteint proprement.', 75, GREEN),
      phase('Semaine légère', 1, 'Deux séries par exercice, mêmes gestes, charges plus faciles.', 60),
    ],
  ),
  template(
    'Reprise en douceur',
    'Débutant',
    'Deux séances courtes et une marche, après une longue pause. Il faut une chaise et une marche stables, un mur, un élastique et un point d’attache solide en hauteur. Après une blessure ou une maladie, l’avis d’un médecin vient d’abord.',
    ['Mardi', 'Vendredi', 'Dimanche'],
    [
      session('1', 'Reprise 1', 'Bouger tout le corps', [['Chat-vache', { sets: '1' }]], [
        ['Squat sur chaise', { ...easy, rir: '4' }],
        ['Pompes mains surélevées', { ...easy, rir: '4' }],
        ['Tirage horizontal élastique', { ...easy, rir: '4' }],
        ['Équilibre sur une jambe', { sets: '2' }],
      ], [['Étirement mollets au mur', { sets: '1' }]]),
      session('2', 'Reprise 2', 'Hanches, dos et gainage', [['Mobilité hanches 90/90', { sets: '1' }]], [
        ['Pont fessier', { ...easy, rir: '4' }],
        ['Tirage vertical élastique', { ...easy, rir: '4' }],
        ['Extension mollets sur marche', { ...easy, rir: '4' }],
        ['Bird dog', { sets: '2' }],
      ], [['Étirement ischio-jambiers', { sets: '1' }]]),
      { id: '3', label: 'Marche', subtitle: 'Allure où l’on peut parler', blocks: [block('Séance', [['Marche rapide', { reps: '20 min' }]])] },
    ],
    [
      phase('Reprendre le rythme', 2, 'Finir chaque séance en se sentant capable d’en faire plus.', 50),
      phase('Construire', 4, 'Ajouter une série aux exercices bien maîtrisés, et 5 minutes de marche.', 60, GREEN),
    ],
  ),
  template(
    'Extérieur',
    'Intermédiaire',
    'Trois séances dehors, avec un banc ou une marche stable, un élastique, des points d’attache solides (dont un en hauteur) et un mur.',
    ['Lundi', 'Mercredi', 'Samedi'],
    [
      session('1', 'Parc 1', 'Jambes, poussée et tirage', [['Mobilité cheville au mur', { sets: '1' }]], [
        ['Montée sur banc'],
        ['Pompes'],
        ['Squat élastique'],
        ['Tirage vertical élastique'],
        ["Planche touches d'épaules"],
      ], [['Étirement pectoraux au mur', { sets: '1' }]]),
      session('2', 'Parc 2', 'Dos et hanches', [["Glissés d'épaules au mur", { sets: '1' }]], [
        ['Tirage horizontal élastique'],
        ['Soulevé de terre roumain élastique'],
        ['Développé épaules élastique'],
        ['Fentes arrière'],
        ['Pallof press', { sets: '2' }],
      ], [['Étirement ischio-jambiers', { sets: '1' }]]),
      { id: '3', label: 'Endurance', subtitle: 'Course facile ou marche rapide', blocks: [block('Échauffement', [WARM_UP]), block('Séance', [['Course Zone 2', { reps: '25 min' }]]), block('Retour au calme', [['Étirement mollets au mur', { sets: '1' }]])] },
    ],
    [
      phase('Prendre ses marques', 2, 'Gestes propres, allure facile.', 60),
      phase('Progresser', 4, 'Élastique plus fort ou quelques répétitions en plus, et 5 minutes d’endurance.', 70, GREEN),
    ],
  ),
]
