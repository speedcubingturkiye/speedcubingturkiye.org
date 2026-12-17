import type { CompetitionListItem } from './types'

// Keep the existing archive, including any event announced before the change but held later.
const FROM = Date.parse('2026-12-17T12:52:47+03:00')

export function isPublishedCompetition(comp: Pick<CompetitionListItem, 'announced_at' | 'organizers'>): boolean {
  const announced = Date.parse(comp.announced_at)
  if (!Number.isFinite(announced)) return false
  if (announced < FROM) return true

  // A WCA user account can organize competitions without a competitor profile (wca_id).
  const id = process.env.WCA_ORGANIZATION_ID?.trim()
  if (!id || !/^[1-9]\d*$/.test(id)) return false
  return comp.organizers?.some((organizer) => String(organizer.id) === id) ?? false
}
