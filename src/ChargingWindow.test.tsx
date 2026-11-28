import { fireEvent, render, screen, within } from '@testing-library/react'
import { format, parseISO } from 'date-fns'
import { expect, it } from 'vitest'
import App from './App'
import { install, requested } from './test/backend'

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
