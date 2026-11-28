export interface FuelSource {
  fuel: string
  perc: number
}

export interface DayMix {
  date: string
  slotCount: number
  complete: boolean
  cleanShare: number
  sources: FuelSource[]
}
