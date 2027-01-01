import { FORMATS, LEVELS, PLACES, type StarterTemplate } from './starter-templates.ts'

/** Valeur vide : pas de tri sur ce critère. */
export interface TemplateFilters {
  level: string
  days: string
  format: string
  place: string
}

export const NO_FILTER: TemplateFilters = { level: '', days: '', format: '', place: '' }

const VALUES: Record<keyof TemplateFilters, (template: StarterTemplate) => string> = {
  level: (template) => template.level,
  days: (template) => String(template.sessions.length),
  format: (template) => template.format,
  place: (template) => template.place,
}

const ORDER: Record<keyof TemplateFilters, readonly string[]> = { level: LEVELS, days: ['2', '3', '4', '5'], format: FORMATS, place: PLACES }

const KEYS = Object.keys(VALUES) as (keyof TemplateFilters)[]

export function filterTemplates(templates: StarterTemplate[], filters: TemplateFilters): StarterTemplate[] {
  return templates.filter((template) => KEYS.every((key) => filters[key] === '' || VALUES[key](template) === filters[key]))
}

/** Choix encore possibles pour un critère, vu les autres : la liste n'est ainsi jamais vide. */
export function filterOptions(templates: StarterTemplate[], filters: TemplateFilters, key: keyof TemplateFilters): string[] {
  const possible = new Set(filterTemplates(templates, { ...filters, [key]: '' }).map(VALUES[key]))
  return ORDER[key].filter((value) => possible.has(value))
}
