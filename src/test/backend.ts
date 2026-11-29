import { vi } from 'vitest'
import type { Charger, CleanPoint, DayMix, Reservation } from '../types'

const chargers: Charger[] = [
  { id: 1, name: 'CP-01', location: 'Canary Wharf, London' },
  { id: 2, name: 'CP-02', location: 'MediaCity, Salford' },
]

export function day(date: string, cleanShare: number, complete = true, slotCount = complete ? 48 : 20): DayMix {
  return {
    date,
    slotCount,
    complete,
    cleanShare,
    sources: [
      { fuel: 'wind', perc: cleanShare },
      { fuel: 'gas', perc: 100 - cleanShare },
      { fuel: 'coal', perc: 0 },
    ],
  }
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

export function install(options: {
  mix?: DayMix[] | 'fail'
  history?: CleanPoint[] | 'fail'
  chargers?: Charger[]
  windowStatus?: number
  windowBody?: { start: string; end: string; cleanShare: number; availableChargers?: Charger[] }
  failSecondCreate?: boolean
} = {}) {
  const reservations: Reservation[] = []
  let creates = 0
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input)
      const method = init?.method ?? 'GET'
      if (url.endsWith('/api/generation-mix')) {
        if (options.mix === 'fail') {
          throw new TypeError('Failed to fetch')
        }
        return json(options.mix ?? [])
      }
      if (url.endsWith('/api/generation-history')) {
        if (options.history === 'fail') {
          throw new TypeError('Failed to fetch')
        }
        return json(options.history ?? [])
      }
      if (url.includes('/api/charging-window')) {
        if (options.windowStatus) {
          return json({}, options.windowStatus)
        }
        return json(options.windowBody)
      }
      if (url.endsWith('/api/chargers')) {
        return json(options.chargers ?? chargers)
      }
      if (url.endsWith('/api/reservations') && method === 'GET') {
        return json(reservations)
      }
      if (url.endsWith('/api/reservations') && method === 'POST') {
        creates += 1
        if (options.failSecondCreate && creates > 1) {
          return json({}, 409)
        }
        const body = JSON.parse(String(init?.body)) as {
          chargerId: number
          userName: string
          startsAt: string
          hours: number
        }
        const created: Reservation = {
          id: reservations.length + 1,
          charger: chargers.find((charger) => charger.id === body.chargerId) ?? chargers[0],
          userName: body.userName,
          startsAt: body.startsAt,
          endsAt: new Date(new Date(body.startsAt).getTime() + body.hours * 60 * 60 * 1000).toISOString(),
        }
        reservations.push(created)
        return json(created)
      }
      if (method === 'DELETE' && url.includes('/api/reservations/')) {
        const id = Number(url.split('/').pop())
        const index = reservations.findIndex((reservation) => reservation.id === id)
        if (index >= 0) {
          reservations.splice(index, 1)
        }
        return json({})
      }
      throw new Error(`Unexpected ${method} ${url}`)
    }),
  )
}

export function requestedUrl(path: string): string | undefined {
  const call = vi.mocked(fetch).mock.calls.find((entry) => String(entry[0]).includes(path))
  return call ? String(call[0]) : undefined
}

export function requested(path: string, method = 'GET'): boolean {
  return vi.mocked(fetch).mock.calls.some((call) => {
    const url = String(call[0])
    const usedMethod = call[1]?.method ?? 'GET'
    return url.includes(path) && usedMethod === method
  })
}
