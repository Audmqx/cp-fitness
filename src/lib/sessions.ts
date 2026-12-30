import type { ProgramSession } from '@/api/coachApi'

export function nextSessionId(sessions: ProgramSession[]): string {
  const used = new Set(sessions.map((session) => session.id))
  for (let i = 0; i < 26; i++) {
    const letter = String.fromCharCode(65 + i)
    if (!used.has(letter)) return letter
  }
  let number = sessions.length + 1
  while (used.has(`S${number}`)) number++
  return `S${number}`
}

function uniqueLabel(label: string, sessions: ProgramSession[]): string {
  const used = new Set(sessions.map((session) => session.label))
  if (!label || !used.has(label)) return label
  let copy = `${label} (copie)`
  for (let number = 2; used.has(copy); number++) copy = `${label} (copie ${number})`
  return copy
}

/**
 * Ajoute des copies indépendantes de séances à la suite d'un programme.
 * Sans `keepPersonal`, les charges et les notes d'exercice, propres à un client, sont vidées.
 */
export function appendSessions(
  sessions: ProgramSession[],
  added: ProgramSession[],
  { keepPersonal }: { keepPersonal: boolean },
): ProgramSession[] {
  const result = [...sessions]
  for (const session of added) {
    const copy = structuredClone(session)
    copy.id = nextSessionId(result)
    copy.label = uniqueLabel(copy.label, result)
    if (!keepPersonal) {
      for (const block of copy.blocks) {
        block.rows = block.rows?.map((row) => ({ ...row, load: '', note: '' }))
      }
    }
    result.push(copy)
  }
  return result
}
