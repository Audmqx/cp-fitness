import type { ProgramBlock, ProgramExerciseRow, ProgramSession } from '@/api/coachApi'
import { EXERCISE_CATALOG } from './exercise-catalog.ts'
import { rowFromLibrary } from './library.ts'
import type { TemplateContent } from './templates.ts'

/**
 * Points de départ pour un adulte en bonne santé, à adapter à chaque personne. Aucune charge : elle se choisit
 * avec le client. Les exercices viennent tous du catalogue.
 * Choix de Charles : un échauffement général, puis directement la séance. Ni étirement ni mobilité, propres à chacun.
 */
export const FORMATS = ['Corps entier', 'Haut / bas', 'Poussée, tirage, jambes', 'Circuit', 'Force', 'Endurance'] as const
export const LEVELS = ['Débutant', 'Intermédiaire', 'Confirmé'] as const
export const PLACES = ['Salle', 'Maison', 'Extérieur'] as const

export type Level = (typeof LEVELS)[number]

export interface StarterTemplate extends TemplateContent {
  format: (typeof FORMATS)[number]
  level: Level
  place: (typeof PLACES)[number]
}

/** Séries, puis ce qui change par rapport au catalogue. */
type Line = [name: string, sets: number, changes?: Partial<Pick<ProgramExerciseRow, 'reps' | 'rir' | 'rest' | 'note'>>]

const BLUE = '#2563eb'
const GREEN = '#16a34a'

const WARM_UP: Line = ['Échauffement général', 1, { note: 'Marche sur place, cercles de bras, squats lents, montées de genoux douces.' }]

function row([name, sets, changes]: Line): ProgramExerciseRow {
  const exercise = EXERCISE_CATALOG.find((item) => item.name === name)
  if (!exercise) throw new Error(`Exercice absent du catalogue : ${name}`)
  return { ...rowFromLibrary(exercise), sets: String(sets), ...changes }
}

/** Séries légères avant la charge, écrites là où elles se font : sur le premier exercice, et sur chaque barre lourde. */
function approach(name: string, rest: string, first: boolean, level: Level): string {
  const equipment = EXERCISE_CATALOG.find((item) => item.name === name)?.equipment ?? ''
  if (/^Barre( \+|$)/.test(equipment) && parseInt(rest, 10) >= 120) return 'D’abord 2 à 4 séries de plus en plus lourdes, non comptées. '
  // Charge lourde malgré un repos plus court, et rarement placée en premier.
  if (!first) return /^Hip thrust (barre|machine)$/.test(name) ? 'D’abord 1 ou 2 séries plus légères, non comptées. ' : ''
  if (/^(Poids du corps|Élastique|Barre de traction)/.test(equipment)) return 'D’abord 1 série en version plus facile, non comptée. '
  return level === 'Débutant' ? 'D’abord 1 série légère, non comptée. ' : 'D’abord 1 ou 2 séries plus légères, non comptées. '
}

const block = (title: string, rows: ProgramExerciseRow[]): ProgramBlock => ({ title, isText: false, rows })
const warmUp = () => block('Échauffement', [row(WARM_UP)])

type Session = (level: Level) => ProgramSession

const session =
  (id: string, label: string, subtitle: string, lines: Line[]): Session =>
  (level) => {
    const rows = lines.map((line, index) => {
      const item = row(line)
      return { ...item, note: approach(line[0], item.rest, index === 0, level) + item.note }
    })
    return { id, label, subtitle, blocks: [warmUp(), block('Séance', rows)] }
  }

/** Exercices enchaînés : peu de repos entre eux, un vrai repos à la fin du tour. */
const circuit =
  (id: string, label: string, subtitle: string, rounds: number, groups: [name: string, reps?: string][][]): Session =>
  () => ({
    id,
    label,
    subtitle,
    blocks: [
      warmUp(),
      ...groups.map((group, groupIndex) => {
        const letter = 'AB'[groupIndex]
        return block(
          `Circuit ${letter} : ${rounds} tours`,
          group.map(([name, reps], index) => {
            const item = row([name, rounds, { rest: index === group.length - 1 ? '90 s' : '20 s' }])
            const order = 'Une série de chaque exercice du circuit, à la suite, puis recommencer. '
            const note = index > 0 ? item.note : `${groupIndex === 0 ? 'D’abord 1 série légère, non comptée. ' : ''}${order}${item.note}`
            return { ...item, exercise: `${letter}${index + 1} ${name}`, reps: reps ?? item.reps, rir: item.rir && '3', note }
          }),
        )
      }),
    ],
  })

const endurance =
  (id: string, label: string, name: string, minutes: number): Session =>
  () => {
    const item = row([name, 1, { reps: `${minutes} min` }])
    return { id, label, subtitle: 'Allure où l’on peut parler', blocks: [block('Séance', [{ ...item, note: `${item.note} Commencer très doucement, ralentir les 3 dernières minutes.` }])] }
  }

const phase = (label: string, weeks: number, description: string, intensityPct: number, color = BLUE) => ({ label, weeks, description, intensityPct, color })

const BEGINNER_PHASES = [
  phase('Apprendre les gestes', 2, 'Charges légères, gestes lents et propres.', 55),
  phase('Progresser', 4, 'Quand toutes les répétitions sont faites proprement, augmenter un peu la charge.', 65, GREEN),
]

const HOME_PHASES = [
  phase('Apprendre les gestes', 2, 'Gestes lents, amplitude confortable.', 55),
  phase('Progresser', 4, 'Ajouter une ou deux répétitions, puis une troisième série sur un ou deux exercices au plus, puis choisir une version plus difficile.', 65, GREEN),
]

const INTERMEDIATE_PHASES = [
  phase('Reprendre ses repères', 1, 'Charges connues, sans chercher à progresser.', 65),
  phase('Progresser', 4, 'Augmenter un peu la charge quand le haut de la fourchette est atteint proprement.', 75, GREEN),
  phase('Semaine légère', 1, 'Une ou deux séries de moins par exercice, mêmes gestes, charges plus faciles.', 60),
]

const ADVANCED_PHASES = [
  phase('Monter en charge', 2, 'Garder 2 ou 3 répétitions en réserve et fixer les charges de départ.', 70),
  phase('Progresser', 3, 'Augmenter un peu la charge quand le haut de la fourchette est atteint proprement.', 78, GREEN),
  phase('Semaine légère', 1, 'Moitié moins de séries, mêmes gestes, charges plus faciles.', 60),
]

const WEEK: Record<number, string[]> = {
  2: ['Lundi', 'Jeudi'],
  3: ['Lundi', 'Mercredi', 'Vendredi'],
  4: ['Lundi', 'Mardi', 'Jeudi', 'Vendredi'],
  5: ['Lundi', 'Mardi', 'Mercredi', 'Vendredi', 'Samedi'],
}

interface Setup extends Pick<StarterTemplate, 'name' | 'format' | 'level' | 'place' | 'description' | 'phases'> {
  days?: string[]
  sessions: Session[]
}

function template({ days, sessions: build, ...setup }: Setup): StarterTemplate {
  const sessions = build.map((make) => make(setup.level))
  const week = days ?? WEEK[sessions.length]
  return {
    ...setup,
    sessions,
    weeklySchedule: week.map((day, index) => ({ day, description: sessions[index].label, sessionId: sessions[index].id, color: index % 2 ? GREEN : BLUE })),
  }
}

/** Plus loin de l'effort maximal pour commencer. */
const easy = { rir: '3' }
const gentle = { rir: '4' }

export const STARTER_TEMPLATES: StarterTemplate[] = [
  template({
    name: 'Débutant, corps entier, 2 séances',
    format: 'Corps entier',
    level: 'Débutant',
    place: 'Salle',
    description: 'Les grands gestes de base, avec haltères et machines simples.',
    sessions: [
      session('1', 'Corps entier 1', 'Jambes, poussée, tirage', [
        ['Squat gobelet', 2, easy],
        ['Développé couché machine', 3, easy],
        ['Tirage horizontal câble', 3, easy],
        ['Pont fessier', 2, easy],
        ['Gainage dynamique (Dead bug)', 2],
      ]),
      session('2', 'Corps entier 2', 'Hanches, dos, épaules', [
        ['Presse à cuisses', 2, easy],
        ['Tirage vertical poitrine', 3, easy],
        ['SDT roumain haltères', 2, easy],
        ['Développé militaire haltères', 2, easy],
        ['Planche sur les genoux', 2],
      ]),
    ],
    phases: BEGINNER_PHASES,
  }),
  template({
    name: 'Débutant, corps entier, 3 séances',
    format: 'Corps entier',
    level: 'Débutant',
    place: 'Salle',
    description: 'Trois séances courtes, avec haltères, poulie et machines. Un jour de repos entre les séances.',
    sessions: [
      session('1', 'Corps entier 1', 'Squat et poussée', [
        ['Squat gobelet', 2, easy],
        ['Développé couché haltères', 3, easy],
        ['Tirage horizontal câble', 2, easy],
        ['Gainage dynamique (Dead bug)', 2],
      ]),
      session('2', 'Corps entier 2', 'Hanches et dos', [
        ['SDT roumain haltères', 2, easy],
        ['Tirage vertical poitrine', 2, easy],
        ['Développé couché machine', 2, easy],
        ['Montée sur banc', 2, easy],
        ['Planche sur les genoux', 2],
      ]),
      session('3', 'Corps entier 3', 'Jambes et épaules', [
        ['Presse à cuisses', 2, easy],
        ['Développé militaire haltères', 2, easy],
        ['Rowing haltère un bras', 2, easy],
        ['Pont fessier', 2, easy],
        ['Bird dog', 2],
      ]),
    ],
    phases: BEGINNER_PHASES,
  }),
  template({
    name: 'Débutant, maison avec élastique, 2 séances',
    format: 'Corps entier',
    level: 'Débutant',
    place: 'Maison',
    description: 'Il faut des élastiques (un long et une petite boucle) et des points d’attache solides, dont un en hauteur.',
    sessions: [
      session('1', 'Élastique 1', 'Jambes, poussée, tirage', [
        ['Squat élastique', 2, easy],
        ['Développé debout élastique', 3, easy],
        ['Tirage horizontal élastique', 3, easy],
        ['Pont fessier élastique', 2, easy],
        ['Gainage dynamique (Dead bug)', 2],
      ]),
      session('2', 'Élastique 2', 'Hanches, dos, épaules', [
        ['Soulevé de terre roumain élastique', 2, easy],
        ['Tirage vertical élastique', 3, easy],
        ['Développé épaules élastique', 2, easy],
        ['Fente statique', 2, easy],
        ['Pallof press', 2],
      ]),
    ],
    phases: HOME_PHASES,
  }),
  template({
    name: 'Débutant, maison sans matériel, 3 séances',
    format: 'Corps entier',
    level: 'Débutant',
    place: 'Maison',
    description: 'Il faut seulement un mur, une chaise stable et un peu de place. Sans matériel, le dos travaille peu en tirage : ajouter un tirage à l’élastique dès que possible.',
    sessions: [
      session('1', 'Maison 1', 'Jambes et poussée', [
        ['Squat au poids du corps', 2, easy],
        ['Pompes mains surélevées', 2, easy],
        ['Pont fessier', 2, easy],
        ['Planche ventrale', 2, { reps: '20 s' }],
      ]),
      session('2', 'Maison 2', 'Une jambe après l’autre et dos', [
        ['Fente statique', 2, easy],
        ['Superman au sol', 2],
        ['Extension mollets une jambe', 2, easy],
        ['Gainage dynamique (Dead bug)', 2],
      ]),
      session('3', 'Maison 3', 'Corps entier', [
        ['Fentes arrière', 2, easy],
        ['Pompes sur les genoux', 2, easy],
        ['Pont fessier une jambe', 2, easy],
        ['Chaise contre un mur', 2, { reps: '20 s' }],
        ['Bird dog', 2],
      ]),
    ],
    phases: HOME_PHASES,
  }),
  template({
    name: 'Débutant, reprise en douceur, 2 séances et une marche',
    format: 'Corps entier',
    level: 'Débutant',
    place: 'Maison',
    description: 'Séances courtes, après une longue pause. Il faut une chaise et une marche stables, un élastique et un point d’attache solide en hauteur. Après une blessure ou une maladie, l’avis d’un médecin vient d’abord.',
    days: ['Mardi', 'Vendredi', 'Dimanche'],
    sessions: [
      session('1', 'Reprise 1', 'Bouger tout le corps', [
        ['Squat sur chaise', 2, gentle],
        ['Pompes mains surélevées', 2, gentle],
        ['Tirage horizontal élastique', 2, gentle],
        ['Équilibre sur une jambe', 2],
      ]),
      session('2', 'Reprise 2', 'Hanches, dos et gainage', [
        ['Pont fessier', 2, gentle],
        ['Tirage vertical élastique', 2, gentle],
        ['Extension mollets sur marche', 2, gentle],
        ['Bird dog', 2],
      ]),
      endurance('3', 'Marche', 'Marche rapide', 20),
    ],
    phases: [
      phase('Reprendre le rythme', 2, 'Finir chaque séance en se sentant capable d’en faire plus.', 50),
      phase('Construire', 4, 'Ajouter une série aux exercices bien maîtrisés, et 5 minutes de marche par semaine, jusqu’à 40.', 60, GREEN),
    ],
  }),
  template({
    name: 'Débutant, circuit, 2 séances',
    format: 'Circuit',
    level: 'Débutant',
    place: 'Maison',
    description: 'Des exercices simples enchaînés, sans sauts. Il faut des haltères, un élastique, un point d’attache solide en hauteur et un support stable.',
    sessions: [
      circuit('1', 'Circuit 1', 'Jambes, poussée, tirage', 2, [
        [['Squat gobelet'], ['Pompes mains surélevées'], ['Tirage horizontal élastique']],
        [['Pont fessier'], ['Élévations latérales', '12–15'], ['Gainage dynamique (Dead bug)']],
      ]),
      circuit('2', 'Circuit 2', 'Hanches, épaules, dos', 2, [
        [['SDT roumain haltères'], ['Développé militaire haltères'], ['Tirage vertical élastique']],
        [['Montée sur banc'], ['Pompes sur les genoux'], ['Bird dog']],
      ]),
    ],
    phases: [
      phase('Apprendre les gestes', 2, 'Charges légères. Prendre plus de repos si le geste se dégrade.', 55),
      phase('Progresser', 4, 'Ajouter une ou deux répétitions, puis un peu de charge, sans accélérer les gestes.', 65, GREEN),
    ],
  }),
  template({
    name: 'Intermédiaire, corps entier, 2 séances',
    format: 'Corps entier',
    level: 'Intermédiaire',
    place: 'Salle',
    description: 'Pour progresser avec peu de temps : deux séances complètes.',
    sessions: [
      session('1', 'Corps entier 1', 'Cuisses, poussée, tirage', [
        ['Presse à cuisses', 4],
        ['Développé couché haltères', 4],
        ['Rowing haltères poitrine appuyée', 4],
        ['SDT roumain haltères', 3],
        ['Planche latérale', 2],
      ]),
      session('2', 'Corps entier 2', 'Jambe par jambe, dos, bras', [
        ['Fentes marchées', 4],
        ['Tirage vertical poitrine', 4],
        ['Développé incliné haltères', 3],
        ['Leg curl assis machine', 3],
        ['Curl haltères alternés', 2],
        ['Extension triceps poulie haute', 2],
      ]),
    ],
    phases: INTERMEDIATE_PHASES,
  }),
  template({
    name: 'Intermédiaire, corps entier, 3 séances',
    format: 'Corps entier',
    level: 'Intermédiaire',
    place: 'Salle',
    description: 'Chaque muscle travaille trois fois par semaine. Il faut savoir faire le squat à la barre. Prévoir un élastique ou une poulie pour le Pallof press.',
    sessions: [
      session('1', 'Corps entier 1', 'Squat et poussée', [
        ['Squat barre (back squat)', 3, { rir: '3' }],
        ['Développé couché haltères', 3],
        ['Rowing haltères poitrine appuyée', 3],
        ['Leg curl assis machine', 3],
        ['Élévations latérales', 2, { rir: '2' }],
        ['Planche latérale', 2],
      ]),
      session('2', 'Corps entier 2', 'Hanches et dos', [
        ['SDT roumain haltères', 3],
        ['Tirage vertical poitrine', 3],
        ['Développé incliné haltères', 3],
        ['Fentes marchées', 3],
        ['Curl haltères alternés', 2],
        ['Pallof press', 2],
      ]),
      session('3', 'Corps entier 3', 'Cuisses, épaules, fessiers', [
        ['Presse à cuisses', 3],
        ['Développé militaire haltères', 3],
        ['Tirage horizontal câble', 3],
        ['Hip thrust haltère', 3],
        ['Pec deck machine', 2],
        ['Extension triceps poulie haute', 2],
      ]),
    ],
    phases: INTERMEDIATE_PHASES,
  }),
  template({
    name: 'Intermédiaire, maison avec haltères, 3 séances',
    format: 'Corps entier',
    level: 'Intermédiaire',
    place: 'Maison',
    description: 'Il faut des haltères réglables et un banc inclinable.',
    sessions: [
      session('1', 'Haltères 1', 'Squat, poussée, tirage', [
        ['Squat gobelet', 3],
        ['Développé couché haltères', 3],
        ['Rowing haltère un bras', 3],
        ['SDT roumain haltères', 3],
        ['Curl haltères alternés', 2],
        ['Planche ventrale', 2, { reps: '30 s' }],
      ]),
      session('2', 'Haltères 2', 'Jambe par jambe et haut du corps', [
        ['Bulgarian split squat', 3],
        ['Développé incliné haltères', 3],
        ['Rowing haltères poitrine appuyée', 3],
        ['Hip thrust haltère', 3],
        ['Élévations latérales', 2, { rir: '2' }],
        ['Gainage dynamique (Dead bug)', 2],
      ]),
      session('3', 'Haltères 3', 'Fentes, épaules, dos', [
        ['Fentes arrière haltères', 3],
        ['Développé militaire haltères', 3],
        ['Rowing haltère un bras', 3],
        ['Soulevé de terre roumain une jambe', 2],
        ['Développé couché au sol haltères', 2],
        ['Extension triceps haltère au-dessus de la tête', 2],
        ['Planche latérale', 2],
      ]),
    ],
    phases: INTERMEDIATE_PHASES,
  }),
  template({
    name: 'Intermédiaire, haut, bas et corps entier, 3 séances',
    format: 'Haut / bas',
    level: 'Intermédiaire',
    place: 'Salle',
    description: 'Une séance pour le haut, une pour le bas, puis un rappel de tout le corps. Il faut savoir faire le squat à la barre. Prévoir un élastique ou une poulie pour le Pallof press.',
    sessions: [
      session('1', 'Haut du corps', 'Poussée et tirage', [
        ['Développé couché haltères', 3],
        ['Rowing haltères poitrine appuyée', 3],
        ['Développé militaire haltères', 3],
        ['Tirage vertical poitrine', 3],
        ['Élévations latérales', 2, { rir: '2' }],
        ['Curl haltères alternés', 2],
        ['Extension triceps poulie haute', 2],
      ]),
      session('2', 'Bas du corps', 'Cuisses, fessiers, gainage', [
        ['Squat barre (back squat)', 3, { rir: '3' }],
        ['SDT roumain haltères', 3],
        ['Fentes marchées', 2],
        ['Leg curl assis machine', 3],
        ['Extension mollets debout', 3, { rir: '2' }],
        ['Pallof press', 2],
      ]),
      session('3', 'Corps entier', 'Rappel de toute la semaine', [
        ['Presse à cuisses', 3],
        ['Développé incliné haltères', 3],
        ['Tirage horizontal câble', 3],
        ['Hip thrust haltère', 3],
        ['Face pull câble', 2],
        ['Planche latérale', 2],
      ]),
    ],
    phases: INTERMEDIATE_PHASES,
  }),
  template({
    name: 'Intermédiaire, haut / bas, 4 séances',
    format: 'Haut / bas',
    level: 'Intermédiaire',
    place: 'Salle',
    description: 'Deux séances pour le haut, deux pour le bas. Il faut savoir faire le squat à la barre. Prévoir un élastique ou une poulie pour le Pallof press.',
    sessions: [
      session('1', 'Haut 1', 'Poussée, tirage, bras', [
        ['Développé couché haltères', 3],
        ['Rowing haltères poitrine appuyée', 3],
        ['Développé militaire haltères', 3],
        ['Tirage vertical poitrine', 3],
        ['Curl haltères alternés', 2],
        ['Extension triceps poulie haute', 2],
      ]),
      session('2', 'Bas 1', 'Cuisses et arrière des jambes', [
        ['Squat barre (back squat)', 3, { rir: '3' }],
        ['SDT roumain haltères', 3],
        ['Leg extension', 2],
        ['Leg curl assis machine', 3],
        ['Extension mollets debout', 3, { rir: '2' }],
        ['Planche latérale', 2],
      ]),
      session('3', 'Haut 2', 'Haut des pectoraux, dos, épaules', [
        ['Développé incliné haltères', 3],
        ['Tirage horizontal câble', 3],
        ['Pec deck machine', 2],
        ['Tirage vertical prise neutre', 3],
        ['Élévations latérales', 3, { rir: '2' }],
        ['Face pull câble', 2],
      ]),
      session('4', 'Bas 2', 'Cuisses, fessiers, gainage', [
        ['Presse à cuisses', 3],
        ['Hip thrust haltère', 3],
        ['Fentes marchées', 2],
        ['Leg curl couché', 2],
        ['Extension mollets assis', 3, { rir: '2' }],
        ['Pallof press', 2],
      ]),
    ],
    phases: INTERMEDIATE_PHASES,
  }),
  template({
    name: 'Intermédiaire, circuit, 3 séances',
    format: 'Circuit',
    level: 'Intermédiaire',
    place: 'Salle',
    description: 'Des exercices enchaînés avec peu de repos, sans sauts ni barre lourde. À faire quand la salle est calme, pour garder les postes. Prévoir un élastique ou une poulie pour le Pallof press.',
    sessions: [
      circuit('1', 'Circuit 1', 'Squat, poussée, tirage', 3, [
        [['Squat gobelet'], ['Développé couché haltères', '10–12'], ['Tirage horizontal câble']],
        [['SDT roumain haltères'], ['Planche ventrale', '30 s'], ['Élévations latérales', '12–15']],
      ]),
      circuit('2', 'Circuit 2', 'Fentes, épaules, dos', 3, [
        [['Fentes arrière haltères'], ['Développé militaire haltères'], ['Tirage vertical poitrine']],
        [['Leg curl assis machine'], ['Curl haltères alternés'], ['Pallof press']],
      ]),
      circuit('3', 'Circuit 3', 'Cuisses, fessiers, haut du corps', 3, [
        [['Presse à cuisses', '12–15'], ['Développé incliné haltères', '10–12'], ['Rowing haltères poitrine appuyée']],
        [['Hip thrust haltère'], ['Extension triceps poulie haute'], ['Gainage dynamique (Dead bug)']],
      ]),
    ],
    phases: [
      phase('Trouver le rythme', 1, 'Charges modérées, gestes propres jusqu’au dernier tour.', 60),
      phase('Progresser', 4, 'Ajouter des répétitions, puis un peu de charge. Ne pas raccourcir le repos de fin de tour.', 70, GREEN),
      phase('Semaine légère', 1, 'Deux tours au lieu de trois.', 55),
    ],
  }),
  template({
    name: 'Intermédiaire, extérieur, 2 séances et une course',
    format: 'Corps entier',
    level: 'Intermédiaire',
    place: 'Extérieur',
    description: 'Il faut un banc ou une marche stable, un élastique et des points d’attache solides, dont un en hauteur.',
    days: ['Lundi', 'Mercredi', 'Samedi'],
    sessions: [
      session('1', 'Parc 1', 'Jambes, poussée et tirage', [
        ['Montée sur banc', 3],
        ['Pompes', 3],
        ['Tirage vertical élastique', 4],
        ['Squat élastique', 3],
        ["Planche touches d'épaules", 2],
      ]),
      session('2', 'Parc 2', 'Dos, hanches, épaules', [
        ['Tirage horizontal élastique', 4],
        ['Soulevé de terre roumain élastique', 3],
        ['Pompes serrées', 3],
        ['Fentes arrière', 3],
        ['Développé épaules élastique', 3],
        ['Pallof press', 2],
      ]),
      endurance('3', 'Endurance', 'Course Zone 2', 25),
    ],
    phases: [
      phase('Prendre ses marques', 2, 'Gestes propres, allure facile.', 60),
      phase('Progresser', 4, 'Élastique plus fort ou quelques répétitions en plus. Course : 5 minutes de plus par semaine, jusqu’à 40.', 70, GREEN),
    ],
  }),
  template({
    name: 'Intermédiaire, endurance et renforcement, 4 séances',
    format: 'Endurance',
    level: 'Intermédiaire',
    place: 'Salle',
    description: 'Deux séances de renforcement et deux d’endurance facile, pour le souffle sans oublier les muscles. Prévoir un élastique ou une poulie pour le Pallof press.',
    days: ['Lundi', 'Mardi', 'Jeudi', 'Samedi'],
    sessions: [
      session('1', 'Renforcement 1', 'Squat, poussée, tirage', [
        ['Squat gobelet', 3],
        ['Développé couché haltères', 3],
        ['Tirage horizontal câble', 3],
        ['Extension mollets debout', 2, { rir: '2' }],
        ['Planche latérale', 2],
      ]),
      endurance('2', 'Vélo facile', 'Vélo allure facile', 30),
      session('3', 'Renforcement 2', 'Hanches, dos, épaules', [
        ['SDT roumain haltères', 3],
        ['Tirage vertical poitrine', 3],
        ['Développé incliné haltères', 2],
        ['Montée sur banc', 2],
        ['Développé militaire haltères', 2],
        ['Pallof press', 2],
      ]),
      endurance('4', 'Course facile', 'Course Zone 2', 35),
    ],
    phases: [
      phase('Installer le rythme', 2, 'Allure facile, même si elle paraît lente.', 60),
      phase('Progresser', 3, 'Chaque semaine, ajouter 5 minutes à une seule séance d’endurance, sans dépasser 45.', 70, GREEN),
      phase('Semaine légère', 1, 'Endurance plus courte, une ou deux séries de moins par exercice.', 55),
    ],
  }),
  template({
    name: 'Confirmé, force, 3 séances',
    format: 'Force',
    level: 'Confirmé',
    place: 'Salle',
    description: 'Squat, développé et soulevé de terre avec peu de répétitions. Pour une personne qui maîtrise déjà ces gestes, avec sécurités ou pareur. Aucun test de charge maximale. Prévoir un élastique ou une poulie pour le Pallof press.',
    sessions: [
      session('1', 'Force 1', 'Squat et développé couché', [
        ['Squat barre (back squat)', 4, { reps: '4–6' }],
        ['Développé couché barre', 4, { reps: '4–6', rest: '180 s' }],
        ['Rowing haltères poitrine appuyée', 3, { reps: '8–10', rest: '120 s' }],
        ['Leg curl assis machine', 2],
        ['Planche latérale', 2],
      ]),
      session('2', 'Force 2', 'Soulevé de terre et développé militaire', [
        ['Soulevé de terre', 3, { reps: '3–5', rir: '3', rest: '240 s' }],
        ['Développé militaire barre', 4, { reps: '4–6', rest: '180 s' }],
        ['Traction prise neutre', 3, { reps: '6–8' }],
        ['Bulgarian split squat', 3, { reps: '8 / jambe' }],
        ['Pallof press', 2],
      ]),
      session('3', 'Force 3', 'Rappel plus léger', [
        ['Squat avant (front squat)', 3, { reps: '5–6', rir: '3', rest: '180 s' }],
        ['Développé couché barre', 4, { reps: '5–6', rir: '3', rest: '180 s' }],
        ['Tirage horizontal câble', 4, { reps: '8–10', rest: '90 s' }],
        ['Hip thrust barre', 2, { reps: '8–10' }],
        ['Face pull câble', 2],
      ]),
    ],
    phases: [
      phase('Poser les charges', 2, 'Garder au moins 3 répétitions en réserve, même si la fiche en indique 2. Gestes identiques à chaque série.', 75),
      phase('Monter en force', 3, 'Ajouter le plus petit poids possible quand toutes les séries sont propres.', 83, GREEN),
      phase('Semaine légère', 1, 'Moitié moins de séries, charges plus faciles.', 65),
    ],
  }),
  template({
    name: 'Confirmé, haut / bas, 4 séances',
    format: 'Haut / bas',
    level: 'Confirmé',
    place: 'Salle',
    description: 'Beaucoup de séries pour prendre du muscle. Pour une personne qui s’entraîne depuis longtemps et récupère bien.',
    sessions: [
      session('1', 'Haut 1', 'Pectoraux, dos, triceps', [
        ['Développé couché barre', 4],
        ['Rowing haltères poitrine appuyée', 4],
        ['Développé incliné haltères', 3],
        ['Tirage vertical poitrine', 3],
        ['Élévations latérales', 3],
        ['Extension triceps poulie haute', 3],
      ]),
      session('2', 'Bas 1', 'Cuisses et arrière des jambes', [
        ['Squat barre (back squat)', 4],
        ['Soulevé de terre roumain barre', 4],
        ['Leg extension', 3],
        ['Leg curl assis machine', 3],
        ['Extension mollets debout', 4],
      ]),
      session('3', 'Haut 2', 'Dos, pectoraux, épaules, biceps', [
        ['Traction prise neutre', 4],
        ['Développé couché haltères', 4],
        ['Développé militaire haltères', 3],
        ['Tirage horizontal câble', 3],
        ['Élévations latérales poulie', 2],
        ['Curl incliné haltères', 3],
      ]),
      session('4', 'Bas 2', 'Cuisses, fessiers, abdominaux', [
        ['Presse à cuisses', 4],
        ['Hip thrust barre', 3],
        ['Bulgarian split squat', 3],
        ['Leg curl couché', 4],
        ['Extension mollets assis', 3],
        ['Crunch câble', 3],
      ]),
    ],
    phases: ADVANCED_PHASES,
  }),
  template({
    name: 'Confirmé, poussée, tirage, jambes, 5 séances',
    format: 'Poussée, tirage, jambes',
    level: 'Confirmé',
    place: 'Salle',
    description: 'Poussée, tirage, jambes, puis haut et bas du corps. Seulement pour une personne qui récupère bien : surveiller la fatigue des épaules et du bas du dos.',
    sessions: [
      session('1', 'Poussée', 'Pectoraux, épaules, triceps', [
        ['Développé couché barre', 4],
        ['Développé incliné haltères', 3],
        ['Développé militaire haltères', 3],
        ['Élévations latérales', 3],
        ['Extension triceps poulie haute', 3],
      ]),
      session('2', 'Tirage', 'Dos, arrière d’épaule, biceps', [
        ['Traction pronation', 4],
        ['Tirage horizontal câble', 3],
        ['Tirage vertical prise neutre', 2],
        ['Face pull câble', 3],
        ['Curl incliné haltères', 3],
      ]),
      session('3', 'Jambes', 'Cuisses et arrière des jambes', [
        ['Squat barre (back squat)', 4],
        ['Soulevé de terre roumain barre', 3],
        ['Presse à cuisses', 3],
        ['Leg curl couché', 3],
        ['Extension mollets debout', 3],
      ]),
      session('4', 'Haut du corps', 'Rappel du haut', [
        ['Développé couché haltères', 3],
        ['Rowing haltères poitrine appuyée', 3],
        ['Tirage vertical poitrine', 3],
        ['Élévations latérales poulie', 3],
        ['Curl marteau', 2],
        ['Extension triceps haltère au-dessus de la tête', 2],
      ]),
      session('5', 'Bas du corps', 'Rappel du bas et abdominaux', [
        ['Hack squat machine', 3],
        ['Hip thrust machine', 3],
        ['Leg extension', 2],
        ['Leg curl assis machine', 3],
        ['Extension mollets assis', 3],
        ['Crunch câble', 3],
      ]),
    ],
    phases: ADVANCED_PHASES,
  }),
]
