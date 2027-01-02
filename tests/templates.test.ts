import assert from 'node:assert/strict'
import { test } from 'node:test'
import { EXERCISE_CATALOG } from '../src/lib/exercise-catalog.ts'
import { MOVEMENTS, movementOf, replaceRow, similarExercises } from '../src/lib/exercise-movement.ts'
import type { ProgramData, ProgramSession } from '../src/api/coachApi.ts'
import { programLimits } from '../src/lib/limits.ts'
import { hasExercise } from '../src/lib/library.ts'
import { STARTER_TEMPLATES } from '../src/lib/starter-templates.ts'
import { filterOptions, filterTemplates, NO_FILTER } from '../src/lib/template-filters.ts'
import { exerciseCode, planFromTemplate, templateFromPlan } from '../src/lib/templates.ts'
import { currentWeek } from '../src/lib/today.ts'
import { buildWorkoutPages, findLastPerformance, plannedExercises } from '../src/lib/workout.ts'

const names = (list: { name: string }[]) => list.map((item) => item.name)

const rowsOf = (session: ProgramSession) => session.blocks.flatMap((block) => (block.rows ?? []).map((row) => ({ ...row, exercise: exerciseCode(row.exercise).name })))
const isEndurance = (session: ProgramSession) => session.blocks.length === 1

test('les modèles vont de l’échauffement général à la séance, sans charge, étirement ni mobilité', () => {
  assert.equal(new Set(STARTER_TEMPLATES.map((item) => item.name)).size, STARTER_TEMPLATES.length)
  for (const template of STARTER_TEMPLATES) {
    for (const session of template.sessions) {
      const rows = rowsOf(session)
      if (!isEndurance(session)) assert.equal(rows[0].exercise, 'Échauffement général', session.label)
      assert.ok(rows.every((row) => row.load === '' && hasExercise(EXERCISE_CATALOG, row.exercise)))
      assert.ok(!rows.some((row) => /Mobilité/.test(movementOf(row.exercise) ?? '')), session.label)
      assert.equal(new Set(rows.map((row) => row.exercise)).size, rows.length, session.label)
      if (!isEndurance(session)) assert.match(rows[1].note, /^D’abord/, session.label)
    }
    assert.ok(currentWeek(template.weeklySchedule, template.sessions, [], new Date(2027, 0, 4))?.every((row) => row.sessionId))
  }
})

/** Repères de l'expert coaching : séries et durée par séance, séries par muscle et par semaine (travail indirect compté pour moitié). */
const LIMITS: Record<string, { sets: [number, number]; minutes: number; weekly: number }> = {
  Débutant: { sets: [8, 12], minutes: 45, weekly: 8 },
  Intermédiaire: { sets: [12, 18], minutes: 60, weekly: 12 },
  Confirmé: { sets: [14, 20], minutes: 75, weekly: 16 },
}
const MUSCLES: Record<string, { direct: string[]; half: string[] }> = {
  pectoraux: { direct: ['Pousser devant soi', 'Écarter les bras'], half: ['Pousser au-dessus de la tête'] },
  dos: { direct: ['Tirer vers le bas', 'Tirer vers soi'], half: [] },
  cuisses: { direct: ['Squat sur deux jambes', 'Jambe par jambe', 'Tendre la jambe'], half: [] },
  ischios: { direct: ['Basculer les hanches', 'Plier la jambe', 'Soulever du sol'], half: ['Monter le bassin'] },
}

function weeklySets(template: (typeof STARTER_TEMPLATES)[number]): Record<string, number> {
  const rows = template.sessions.flatMap(rowsOf)
  const count = (families: string[]) => rows.filter((row) => families.includes(movementOf(row.exercise) ?? '')).reduce((sum, row) => sum + Number(row.sets), 0)
  return Object.fromEntries(Object.entries(MUSCLES).map(([muscle, { direct, half }]) => [muscle, count(direct) + count(half) / 2]))
}

test('le volume et la durée suivent le niveau', () => {
  for (const template of STARTER_TEMPLATES) {
    const limits = LIMITS[template.level]
    for (const session of template.sessions.filter((item) => !isEndurance(item))) {
      const rows = rowsOf(session).slice(1)
      const sets = rows.reduce((sum, row) => sum + Number(row.sets), 0)
      const minutes = 5 + rows.reduce((sum, row) => sum + Number(row.sets) * (40 + (parseInt(row.rest, 10) || 0)), 0) / 60
      assert.ok(sets >= limits.sets[0] && sets <= limits.sets[1], `${template.name}, ${session.label} : ${sets} séries`)
      assert.ok(minutes <= limits.minutes, `${template.name}, ${session.label} : ${Math.round(minutes)} min`)
    }
    for (const [muscle, sets] of Object.entries(weeklySets(template))) assert.ok(sets <= limits.weekly, `${template.name}, ${muscle} : ${sets}`)
  }
})

test('le tri ne mène jamais à une liste vide', () => {
  assert.equal(filterTemplates(STARTER_TEMPLATES, NO_FILTER).length, STARTER_TEMPLATES.length)
  const filters = { ...NO_FILTER, level: 'Confirmé' }
  assert.deepEqual(filterOptions(STARTER_TEMPLATES, filters, 'days'), ['3', '4', '5'])
  assert.deepEqual(filterOptions(STARTER_TEMPLATES, filters, 'level'), ['Débutant', 'Intermédiaire', 'Confirmé'])
  for (const format of filterOptions(STARTER_TEMPLATES, filters, 'format')) assert.ok(filterTemplates(STARTER_TEMPLATES, { ...filters, format }).length > 0)
})

test('blessures et douleurs : seulement avec l’accord santé', () => {
  const program = {
    objectives: { constraints: 'Pas de sauts', motivation: ' ' },
    healthAnamnesis: { injuries: 'Entorse' },
    painPoints: [{ zone: 'Épaule', type: '', intensity: '', trigger: 'bras levés' }],
  } as unknown as ProgramData
  assert.deepEqual(programLimits(program, false), [{ label: 'À respecter', text: 'Pas de sauts' }])
  assert.deepEqual(programLimits(program, true).map((item) => item.text), ['Entorse', 'Épaule, bras levés', 'Pas de sauts'])
  const noted = { ...program, postureProtocol: { ...program.postureProtocol, attentionNotes: 'Dos à surveiller' } }
  assert.ok(programLimits(noted, true).some(({ text }) => text === 'Dos à surveiller'))
  assert.ok(!programLimits(noted, true, true).some(({ text }) => text === 'Dos à surveiller'))
})

test('partir d’un modèle crée des séances indépendantes, reliées au planning', () => {
  const template = STARTER_TEMPLATES[0]
  const first = planFromTemplate(template)
  const second = planFromTemplate(template)
  assert.notEqual(first.sessions[0].id, second.sessions[0].id)
  assert.equal(first.weeklySchedule[1].sessionId, first.sessions[1].id)
  first.sessions[0].blocks[0].rows![0].exercise = 'Autre'
  assert.equal(template.sessions[0].blocks[0].rows![0].exercise, 'Échauffement général')
})

test('un modèle tiré d’un client perd ses charges, ses notes et ses textes', () => {
  const row = { exercise: 'A1 Pompes', sets: '3', reps: '8', rir: '2', rest: '', load: '20', note: 'Attention à ton épaule', videoUrl: '' }
  const plan = {
    sessions: [{ id: 'A', label: 'Haut', subtitle: 'Pour Léa', blocks: [{ title: 'Force', isText: false, rows: [row] }, { title: 'Mot', isText: true, lines: ['Courage Léa'] }] }],
    phases: [{ label: 'Base', weeks: 2, description: 'Après son opération', intensityPct: 60, color: '' }],
    weeklySchedule: [{ day: 'Lundi', description: 'Haut avec Léa', color: '', sessionId: 'A' }, { day: 'Mardi', description: 'Kiné', color: '' }],
  }
  const clean = templateFromPlan(plan, EXERCISE_CATALOG, { keepTexts: false })
  assert.doesNotMatch(JSON.stringify(clean), /Léa|épaule|opération|Kiné|"20"/)
  assert.match(clean.sessions[0].blocks[0].rows![0].note, /Corps droit/)
  assert.deepEqual(clean.weeklySchedule.map((item) => item.description), ['Haut'])
  const kept = templateFromPlan(plan, EXERCISE_CATALOG, { keepTexts: true })
  assert.match(JSON.stringify(kept), /Courage Léa/)
  assert.doesNotMatch(JSON.stringify(kept), /Attention/)
})

test('chaque exercice du catalogue a un geste, une seule fois', () => {
  const listed = Object.entries(MOVEMENTS).flatMap(([, list]) => list)
  assert.equal(new Set(listed).size, listed.length)
  for (const name of listed) assert.ok(hasExercise(EXERCISE_CATALOG, name), name)
  const without = names(EXERCISE_CATALOG).filter((name) => !movementOf(name))
  assert.deepEqual(without, ['Curl poignets haltères', 'Relevé de pointes contre un mur', 'Équilibre sur une jambe', 'Échauffement général'])
})

test('propose d’abord le même geste avec un autre matériel', () => {
  const proposed = similarExercises('A1 Tirage vertical poitrine', EXERCISE_CATALOG).slice(0, 3)
  assert.ok(proposed.every((item) => movementOf(item.name) === 'Tirer vers le bas' && item.equipment !== 'Poulie'), names(proposed).join())
  assert.equal(new Set(proposed.map((item) => item.equipment)).size, 3)
  assert.ok(!names(similarExercises('Pompes', EXERCISE_CATALOG, { excluded: ['Développé couché barre'] })).includes('Développé couché barre'))
  const own = { ...EXERCISE_CATALOG[0], name: 'Mon tirage', muscleGroup: 'Dos' }
  assert.ok(names(similarExercises('Mon tirage', [...EXERCISE_CATALOG, own])).includes('Rowing machine'))
  const hinge = names(similarExercises('SDT roumain haltères', EXERCISE_CATALOG)).slice(0, 3)
  assert.deepEqual(hinge, ['Soulevé de terre roumain barre', 'Soulevé de terre kettlebell', 'Soulevé de terre roumain élastique'])
  const home = similarExercises('Développé couché machine', EXERCISE_CATALOG, { available: 'Haltères 2 à 12 kg, élastique' }).slice(0, 5)
  assert.ok(home.every((item) => /^(Haltères|Élastique|Poids du corps)$/.test(item.equipment ?? '')), names(home).join())
  const gym = similarExercises('Développé couché haltères', EXERCISE_CATALOG, { available: 'Salle de sport' })
  assert.deepEqual(gym, similarExercises('Développé couché haltères', EXERCISE_CATALOG))
  assert.match(similarExercises('Développé couché barre', EXERCISE_CATALOG, { available: 'Aucun' })[0].equipment ?? '', /Poids du corps/)
  assert.deepEqual(similarExercises('Inconnu', EXERCISE_CATALOG), [])
})

test('remplacer garde le superset et le nombre de séries, pas la charge', () => {
  const row = { exercise: 'A2 Pompes', sets: '5', reps: '20', rir: '', rest: '', load: '10', note: 'x', videoUrl: '' }
  const next = replaceRow(row, EXERCISE_CATALOG[0])
  assert.deepEqual([next.exercise, next.sets, next.reps, next.load], ['A2 Développé couché barre', '5', '6–8', ''])
  assert.equal(replaceRow({ ...row, rir: '4' }, EXERCISE_CATALOG[0]).rir, '4')
  assert.deepEqual(exerciseCode('Mobilité hanches 90/90'), { code: '', name: 'Mobilité hanches 90/90' })
})

test('la séance envoyée garde l’objectif prévu, sans les notes du coach', () => {
  const planned = plannedExercises({ id: 'A', label: '', subtitle: '', blocks: [{ title: '', isText: false, rows: [{ exercise: 'Squat', sets: '3', reps: '8', rir: '2', rest: '90 s', load: '60', note: 'Genou', videoUrl: '' }] }] })
  assert.deepEqual(planned, [{ exercise: 'Squat', sets: '3', reps: '8', load: '60', rir: '2' }])
})

test('un circuit se suit sur une page, et retrouve les charges du même exercice fait seul', () => {
  const circuit = STARTER_TEMPLATES.find((item) => item.format === 'Circuit')!
  const pages = buildWorkoutPages(circuit.sessions[0])
  assert.deepEqual(pages.map((page) => (page.type === 'exercise' ? page.items.length : 0)), [1, 3, 3])
  const done = { exercise: 'Squat gobelet', performedAt: '2027-01-01T10:00:00Z', sets: [{ load: '12', reps: '10', note: '' }] }
  assert.equal(findLastPerformance('A1 Squat gobelet', [done], []), done)
})
