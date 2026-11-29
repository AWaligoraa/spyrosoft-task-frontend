import { expect, it } from 'vitest'
import { calendarFile } from './calendarFile'
import type { Reservation } from './types'

const reservation: Reservation = {
  id: 4,
  charger: { id: 1, name: 'CP-01', location: 'Canary Wharf', city: 'London' },
  userName: 'Anna',
  startsAt: '2026-12-01T14:00:00.000Z',
  endsAt: '2026-12-01T16:00:00.000Z',
}

it('writes one calendar event for a reservation', () => {
  const file = calendarFile([reservation], ['Canary Wharf, London'])

  expect(file).toContain('BEGIN:VCALENDAR')
  expect(file).toContain('UID:reservation-4@energy-mix')
  expect(file).toContain('DTSTART:20261201T140000Z')
  expect(file).toContain('DTEND:20261201T160000Z')
  expect(file).toContain('SUMMARY:CP-01 · Canary Wharf\\, London')
  expect(file).toContain('DESCRIPTION:Anna')
  expect(file).toContain('END:VCALENDAR')
})
