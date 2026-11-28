import { apiUrl } from './config'
import type { DayMix, OptimalWindow } from './types'

export const chargingHoursMessage = 'Charging time must be between 1 and 6 hours'

const notEnoughForecastMessage = 'Not enough forecast data to find a charging window'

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

export async function getChargingWindow(hours: number): Promise<OptimalWindow> {
  let response: Response
  try {
    response = await fetch(`${apiUrl}/api/charging-window?hours=${hours}`)
  } catch {
    throw new Error('Could not reach the backend')
  }
  if (response.status === 400) {
    throw new Error(chargingHoursMessage)
  }
  if (response.status === 422) {
    throw new Error(notEnoughForecastMessage)
  }
  if (!response.ok) {
    throw new Error(`Could not load the charging window (${response.status})`)
  }
  return response.json()
}
