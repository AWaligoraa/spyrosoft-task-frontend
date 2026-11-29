import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import App from './App'
import { day, install } from './test/backend'

it('shows one day of the generation mix', async () => {
  install({ mix: [day('2026-11-28', 61)] })
  render(<App />)

  expect(await screen.findByRole('heading', { name: '28 November 2026' })).toBeInTheDocument()
  expect(screen.getByText('61.0%')).toBeInTheDocument()
  expect(screen.getByText('Full day, 48 slots')).toBeInTheDocument()
  expect(screen.queryByRole('heading', { name: '29 November 2026' })).not.toBeInTheDocument()
})

it('shows two days of the generation mix', async () => {
  install({ mix: [day('2026-11-28', 61), day('2026-11-29', 72)] })
  render(<App />)

  expect(await screen.findByRole('heading', { name: '28 November 2026' })).toBeInTheDocument()
  expect(screen.getByRole('heading', { name: '29 November 2026' })).toBeInTheDocument()
  expect(screen.queryByRole('heading', { name: '30 November 2026' })).not.toBeInTheDocument()
})

it('shows three days of the generation mix', async () => {
  install({
    mix: [day('2026-11-28', 61), day('2026-11-29', 72), day('2026-11-30', 55)],
  })
  render(<App />)

  expect(await screen.findByRole('heading', { name: '28 November 2026' })).toBeInTheDocument()
  expect(screen.getByRole('heading', { name: '29 November 2026' })).toBeInTheDocument()
  expect(screen.getByRole('heading', { name: '30 November 2026' })).toBeInTheDocument()
  expect(screen.getByText('Wind')).toBeInTheDocument()
  expect(screen.getByText('Gas')).toBeInTheDocument()
})

it('marks an incomplete day instead of treating it as a full one', async () => {
  install({ mix: [day('2026-11-30', 40, false, 20)] })
  render(<App />)

  expect(await screen.findByText('Partial day, average of 20 slots')).toBeInTheDocument()
  expect(screen.queryByText('Full day, 48 slots')).not.toBeInTheDocument()
})

it('shows an error when the generation mix cannot be loaded', async () => {
  install({ mix: 'fail' })
  render(<App />)

  expect(await screen.findByText('Could not reach the backend')).toBeInTheDocument()
})

it('shows the clean energy history for the previous week', async () => {
  install({
    mix: [day('2026-11-28', 61)],
    history: [
      { from: '2026-11-21T00:00:00Z', date: '2026-11-21', cleanShare: 40 },
      { from: '2026-11-21T00:30:00Z', date: '2026-11-21', cleanShare: 55 },
    ],
  })
  render(<App />)

  expect(await screen.findByRole('heading', { name: 'Clean energy over the last 7 days' })).toBeInTheDocument()
  expect(screen.getByText('Each point is 30 minutes, for the seven London days before today.')).toBeInTheDocument()
  expect(screen.getByRole('heading', { name: '28 November 2026' })).toBeInTheDocument()
})

it('keeps the mix when the history cannot be loaded', async () => {
  install({ mix: [day('2026-11-28', 61)], history: 'fail' })
  render(<App />)

  expect(await screen.findByRole('heading', { name: '28 November 2026' })).toBeInTheDocument()
  expect(screen.getByText('Could not load the history')).toBeInTheDocument()
  expect(screen.getByText('61.0%')).toBeInTheDocument()
})
