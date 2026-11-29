import { fireEvent, render, screen, within } from '@testing-library/react'
import { expect, it } from 'vitest'
import App from './App'
import { install, requested } from './test/backend'

async function reservationForm() {
  await screen.findByRole('button', { name: 'Book' })
  return within(document.querySelector('.reservations') as HTMLElement)
}

async function bookAnna() {
  const form = await reservationForm()
  fireEvent.change(form.getByLabelText('Name'), { target: { value: 'Anna' } })
  fireEvent.change(form.getByLabelText('Starts'), { target: { value: '2026-12-01T15:00' } })
  fireEvent.click(form.getByRole('button', { name: 'Book' }))
  return form
}

it('requires a name before saving a reservation', async () => {
  install()
  render(<App />)
  const form = await reservationForm()

  fireEvent.click(form.getByRole('button', { name: 'Book' }))

  expect(screen.getByText('Name is required')).toBeInTheDocument()
  expect(requested('/api/reservations', 'POST')).toBe(false)
})

it('rejects a reservation that starts in the past', async () => {
  install()
  render(<App />)
  const form = await reservationForm()

  fireEvent.change(form.getByLabelText('Name'), { target: { value: 'Anna' } })
  fireEvent.change(form.getByLabelText('Starts'), { target: { value: '2020-01-01T10:00' } })
  fireEvent.click(form.getByRole('button', { name: 'Book' }))

  expect(screen.getByText('Reservation cannot start in the past')).toBeInTheDocument()
  expect(requested('/api/reservations', 'POST')).toBe(false)
})

it('rejects a reservation longer than six hours', async () => {
  install()
  render(<App />)
  const form = await reservationForm()

  fireEvent.change(form.getByLabelText('Name'), { target: { value: 'Anna' } })
  fireEvent.change(form.getByLabelText('Starts'), { target: { value: '2026-12-01T15:00' } })
  fireEvent.change(form.getByRole('spinbutton'), { target: { value: '8' } })
  fireEvent.click(form.getByRole('button', { name: 'Book' }))

  expect(screen.getByText('Charging time must be between 1 and 6 hours')).toBeInTheDocument()
  expect(requested('/api/reservations', 'POST')).toBe(false)
})

it('saves a reservation onto the calendar and the list', async () => {
  install()
  render(<App />)

  await bookAnna()

  expect(await screen.findByText('15:00–17:00')).toBeInTheDocument()
  expect(screen.getByText('1 Dec 2026, 15:00–17:00')).toBeInTheDocument()
  expect(screen.getAllByText('Anna').length).toBeGreaterThan(0)
  expect(screen.getByRole('button', { name: 'Export calendar' })).toBeInTheDocument()
})

it('shows a message when the selected charger is already booked', async () => {
  install({ failSecondCreate: true })
  render(<App />)
  const form = await bookAnna()
  await screen.findByText('15:00–17:00')

  fireEvent.click(form.getByRole('button', { name: 'Book' }))

  expect(await screen.findByText('This charger is already booked for that time')).toBeInTheDocument()
})

it('removes a reservation from the calendar when it is cancelled', async () => {
  install()
  render(<App />)

  await bookAnna()
  await screen.findByText('15:00–17:00')
  fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))

  expect(await screen.findByText('No reservations yet.')).toBeInTheDocument()
  expect(screen.queryByText('15:00–17:00')).not.toBeInTheDocument()
})
