import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import App from './App'
import { install } from './test/backend'

it('renders the mix, the charging form and the reservation form', async () => {
  install()
  render(<App />)

  expect(screen.getByRole('heading', { name: 'Energy mix' })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Find window' })).toBeInTheDocument()
  expect(await screen.findByRole('button', { name: 'Book' })).toBeInTheDocument()
  expect(screen.getByRole('option', { name: 'CP-01 · Canary Wharf, London' })).toBeInTheDocument()
})
