import { fireEvent, render, screen, within } from '@testing-library/react'
import { format, parseISO } from 'date-fns'
import { expect, it } from 'vitest'
import App from './App'
import { install, requested, requestedUrl } from './test/backend'
import type { Charger } from './types'

const cityChargers: Charger[] = [
  { id: 1, name: 'CP-01', location: 'Canary Wharf', city: 'London' },
  { id: 4, name: 'CP-04', location: 'Greenwich', city: 'London' },
  { id: 2, name: 'CP-02', location: 'MediaCity', city: 'Salford' },
]

function windowSection() {
  return within(document.querySelector('.window') as HTMLElement)
}

function chargingHours() {
  return within(document.querySelector('.window') as HTMLElement).getByRole('spinbutton')
}

it('rejects a charging time of zero hours', () => {
  install()
  render(<App />)

  fireEvent.change(chargingHours(), { target: { value: '0' } })
  fireEvent.click(screen.getByRole('button', { name: 'Find window' }))

  expect(screen.getByText('Charging time must be between 1 and 6 hours')).toBeInTheDocument()
  expect(requested('/api/charging-window')).toBe(false)
})

it('rejects a charging time of seven hours', () => {
  install()
  render(<App />)

  fireEvent.change(chargingHours(), { target: { value: '7' } })
  fireEvent.click(screen.getByRole('button', { name: 'Find window' }))

  expect(screen.getByText('Charging time must be between 1 and 6 hours')).toBeInTheDocument()
  expect(requested('/api/charging-window')).toBe(false)
})

it('shows the charging window in the browser timezone', async () => {
  const start = '2026-11-28T10:00:00Z'
  const end = '2026-11-28T12:00:00Z'
  install({ windowBody: { start, end, cleanShare: 80.25 } })
  render(<App />)

  fireEvent.click(screen.getByRole('button', { name: 'Find window' }))

  const expected = `${format(parseISO(start), 'd MMMM yyyy, HH:mm')} – ${format(parseISO(end), 'd MMMM yyyy, HH:mm')}`
  expect(await screen.findByText(expected)).toBeInTheDocument()
  expect(screen.getByText('Clean energy: 80.3%')).toBeInTheDocument()
})

it('shows an error when the forecast cannot fill the charging window', async () => {
  install({ windowStatus: 422 })
  render(<App />)

  fireEvent.click(screen.getByRole('button', { name: 'Find window' }))

  expect(await screen.findByText('Not enough forecast data to find a charging window')).toBeInTheDocument()
})

it('does not ask for bookings when the checkbox is off', async () => {
  install({ windowBody: { start: '2026-11-28T10:00:00Z', end: '2026-11-28T12:00:00Z', cleanShare: 70 } })
  render(<App />)

  fireEvent.click(screen.getByRole('button', { name: 'Find window' }))

  const url = requestedUrl('/api/charging-window') ?? ''
  expect(url).toContain('hours=2')
  expect(url).not.toContain('bookable')
})

it('asks for a bookable window in every city', async () => {
  install({ windowBody: { start: '2026-11-28T10:00:00Z', end: '2026-11-28T12:00:00Z', cleanShare: 70 } })
  render(<App />)

  fireEvent.click(screen.getByRole('checkbox', { name: 'Only a time I can book' }))
  fireEvent.click(screen.getByRole('button', { name: 'Find window' }))

  const url = requestedUrl('/api/charging-window') ?? ''
  expect(url).toContain('bookable=true')
  expect(url).not.toContain('city=')
})

it('asks for a bookable window in the chosen city and lists the free chargers', async () => {
  const start = '2026-11-28T10:00:00Z'
  const end = '2026-11-28T12:00:00Z'
  install({
    chargers: cityChargers,
    windowBody: {
      start,
      end,
      cleanShare: 70,
      availableChargers: [{ id: 4, name: 'CP-04', location: 'Greenwich', city: 'London' }],
    },
  })
  render(<App />)

  await screen.findByRole('option', { name: 'London' })
  fireEvent.click(screen.getByRole('checkbox', { name: 'Only a time I can book' }))
  fireEvent.change(windowSection().getByRole('combobox'), { target: { value: 'London' } })
  fireEvent.click(screen.getByRole('button', { name: 'Find window' }))

  const url = requestedUrl('/api/charging-window') ?? ''
  expect(url).toContain('bookable=true')
  expect(url).toContain('city=London')
  expect(await screen.findByText('CP-04 · Greenwich, London')).toBeInTheDocument()
})

it('shows the city message when that city has no free window', async () => {
  install({ chargers: cityChargers, windowStatus: 422 })
  render(<App />)

  await screen.findByRole('option', { name: 'London' })
  fireEvent.click(screen.getByRole('checkbox', { name: 'Only a time I can book' }))
  fireEvent.change(windowSection().getByRole('combobox'), { target: { value: 'London' } })
  fireEvent.click(screen.getByRole('button', { name: 'Find window' }))

  expect(await screen.findByText('No free charging window in that city')).toBeInTheDocument()
})
