import { apiUrl } from './config'
import type { DayMix } from './types'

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
