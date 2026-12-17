import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { getCompetition, getCompetitions, getNextCompetition } from './competitions'
import { isPublishedCompetition } from './publication'

const account = { id: 42, name: 'Club', wca_id: null }
const other = { ...account, id: 7 }
const event = {
  id: 'Open2027',
  announced_at: '2026-12-17T09:52:47Z',
  start_date: '2027-03-01',
  end_date: '2027-03-01',
  organizers: [other, account],
  delegates: [],
}

describe('WCA calendar', () => {
  beforeEach(() => {
    vi.stubEnv('WCA_ORGANIZATION_ID', '42')
  })
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.unstubAllEnvs()
    vi.useRealTimers()
  })

  it('uses the announcement instant and the account id, even without a WCA ID', () => {
    expect(isPublishedCompetition(event)).toBe(true)
    expect(isPublishedCompetition({ ...event, organizers: [other] })).toBe(false)
    expect(isPublishedCompetition({ ...event, organizers: [], announced_at: '2026-12-17T12:52:46+03:00' })).toBe(true)
    expect(isPublishedCompetition({ ...event, announced_at: '' })).toBe(false)
  })

  it.each([undefined, '', '42x'])('keeps the archive when the configured id is %s', (id) => {
    vi.stubEnv('WCA_ORGANIZATION_ID', id)
    expect(isPublishedCompetition(event)).toBe(false)
    expect(isPublishedCompetition({ ...event, announced_at: '2026-10-01T00:00:00Z' })).toBe(true)
  })

  it('applies the same rule to the calendar, next event and direct URLs', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2027-01-01T12:00:00Z'))
    const outside = { ...event, id: 'Other2027', start_date: '2027-02-01', organizers: [other], delegates: [account] }
    const archive = { ...outside, id: 'Past2026', announced_at: '2026-10-01T00:00:00Z', start_date: '2026-11-01', end_date: '2026-11-01' }
    const items = [outside, archive, event]
    vi.stubGlobal('fetch', async (url: string) => Response.json(
      url.includes('competitions?') ? items : items.find((item) => url.endsWith('/' + item.id)),
    ))
    expect((await getCompetitions()).map((comp) => comp.id)).toEqual([event.id, archive.id])
    expect((await getNextCompetition())?.comp.id).toBe(event.id)
    expect(await getCompetition(outside.id)).toBeNull()
    expect((await getCompetition(archive.id))?.id).toBe(archive.id)
    expect((await getCompetition(event.id))?.id).toBe(event.id)
  })
})
