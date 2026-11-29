import { apiUrl } from './config'
import type { Charger, CleanPoint, CreateReservationRequest, DayMix, OptimalWindow, Reservation } from './types'

export const chargingHoursMessage = 'Charging time must be between 1 and 6 hours'

const notEnoughForecastMessage = 'Not enough forecast data to find a charging window'
const noFreeWindowMessage = 'No free charging window'
const noFreeWindowInCityMessage = 'No free charging window in that city'
const noChargerInCityMessage = 'No charger in that city'

export async function getGenerationMix(): Promise<DayMix[]> {
  let response: Response
  try {
    response = await fetch(`${apiUrl}/api/generation-mix`)
  } catch {
    throw new Error('Could not reach the backend')
  }
  if (!response.ok) {
    throw new Error(`Could not load the mix (${response.status})`)
  }
  return response.json()
}

export async function getGenerationHistory(): Promise<CleanPoint[]> {
  let response: Response
  try {
    response = await fetch(`${apiUrl}/api/generation-history`)
  } catch {
    throw new Error('Could not load the history')
  }
  if (!response.ok) {
    throw new Error(`Could not load the history (${response.status})`)
  }
  return response.json()
}

export async function getChargingWindow(hours: number, bookable = false, city = ''): Promise<OptimalWindow> {
  const params = new URLSearchParams({ hours: String(hours) })
  if (bookable) {
    params.set('bookable', 'true')
    if (city) {
      params.set('city', city)
    }
  }
  let response: Response
  try {
    response = await fetch(`${apiUrl}/api/charging-window?${params}`)
  } catch {
    throw new Error('Could not reach the backend')
  }
  if (response.status === 400) {
    throw new Error(chargingHoursMessage)
  }
  if (response.status === 422) {
    if (bookable && city) {
      throw new Error(noFreeWindowInCityMessage)
    }
    if (bookable) {
      throw new Error(noFreeWindowMessage)
    }
    throw new Error(notEnoughForecastMessage)
  }
  if (response.status === 404) {
    throw new Error(noChargerInCityMessage)
  }
  if (!response.ok) {
    throw new Error(`Could not load the charging window (${response.status})`)
  }
  return response.json()
}

export async function getChargers(): Promise<Charger[]> {
  return readJson(`${apiUrl}/api/chargers`, 'Could not load chargers')
}

export async function getReservations(): Promise<Reservation[]> {
  return readJson(`${apiUrl}/api/reservations`, 'Could not load reservations')
}

export async function createReservation(request: CreateReservationRequest): Promise<Reservation> {
  let response: Response
  try {
    response = await fetch(`${apiUrl}/api/reservations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
    })
  } catch {
    throw new Error('Could not reach the backend')
  }
  if (response.status === 409) {
    throw new Error('This charger is already booked for that time')
  }
  if (response.status === 400) {
    throw new Error('Reservation cannot start in the past')
  }
  if (response.status === 404) {
    throw new Error('Charger was not found')
  }
  if (!response.ok) {
    throw new Error(`Could not save the reservation (${response.status})`)
  }
  return response.json()
}

export async function cancelReservation(id: number): Promise<void> {
  let response: Response
  try {
    response = await fetch(`${apiUrl}/api/reservations/${id}`, { method: 'DELETE' })
  } catch {
    throw new Error('Could not reach the backend')
  }
  if (response.status === 404) {
    throw new Error('Reservation was not found')
  }
  if (!response.ok) {
    throw new Error(`Could not cancel the reservation (${response.status})`)
  }
}

async function readJson<T>(url: string, failure: string): Promise<T> {
  let response: Response
  try {
    response = await fetch(url)
  } catch {
    throw new Error('Could not reach the backend')
  }
  if (!response.ok) {
    throw new Error(`${failure} (${response.status})`)
  }
  return response.json()
}
