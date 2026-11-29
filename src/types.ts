export interface FuelSource {
  fuel: string
  perc: number
}

export interface CleanPoint {
  from: string
  date: string
  cleanShare: number
}

export interface DayMix {
  date: string
  slotCount: number
  complete: boolean
  cleanShare: number
  sources: FuelSource[]
}

export interface OptimalWindow {
  start: string
  end: string
  cleanShare: number
  availableChargers?: Charger[]
}

export interface Charger {
  id: number
  name: string
  location: string
  city?: string
}

export interface Reservation {
  id: number
  charger: Charger
  userName: string
  startsAt: string
  endsAt: string
}

export interface CreateReservationRequest {
  chargerId: number
  userName: string
  startsAt: string
  hours: number
}
