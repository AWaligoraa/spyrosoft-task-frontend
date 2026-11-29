import { format } from 'date-fns'
import { pl } from 'date-fns/locale'
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'

export type Language = 'en' | 'pl'

const fuelPl: Record<string, string> = {
  biomass: 'biomasa',
  nuclear: 'atom',
  hydro: 'hydro',
  wind: 'wiatr',
  solar: 'słońce',
  gas: 'gaz',
  coal: 'węgiel',
  imports: 'import',
  other: 'inne',
}

const exactPl: Record<string, string> = {
  'Could not reach the backend': 'Nie udało się połączyć z serwerem',
  'Could not load the history': 'Nie udało się wczytać historii',
  'No half-hour history for those days.': 'Brak półgodzinnej historii dla tych dni.',
  'Charging time must be between 1 and 6 hours': 'Czas ładowania musi wynosić od 1 do 6 godzin',
  'Not enough forecast data to find a charging window': 'Za mało danych prognozy, żeby znaleźć okno ładowania',
  'No free charging window': 'Brak wolnego okna ładowania',
  'No free charging window in that city': 'Brak wolnego okna ładowania w tym mieście',
  'No charger in that city': 'Brak ładowarki w tym mieście',
  'This charger is already booked for that time': 'Ta ładowarka jest już zarezerwowana w tym czasie',
  'Reservation cannot start in the past': 'Rezerwacja nie może zaczynać się w przeszłości',
  'Charger was not found': 'Nie znaleziono ładowarki',
  'Reservation was not found': 'Nie znaleziono rezerwacji',
  'Choose a charger': 'Wybierz ładowarkę',
  'Name is required': 'Imię jest wymagane',
  'Choose a start time': 'Wybierz godzinę startu',
  'Could not save the reservation': 'Nie udało się zapisać rezerwacji',
  'Could not cancel the reservation': 'Nie udało się anulować rezerwacji',
}

const patternPl: Array<[RegExp, (match: RegExpMatchArray) => string]> = [
  [/^Could not load the mix \((\d+)\)$/, (match) => `Nie udało się wczytać miksu (${match[1]})`],
  [/^Could not load the history \((\d+)\)$/, (match) => `Nie udało się wczytać historii (${match[1]})`],
  [/^Could not load the charging window \((\d+)\)$/, (match) => `Nie udało się wczytać okna ładowania (${match[1]})`],
  [/^Could not load chargers \((\d+)\)$/, (match) => `Nie udało się wczytać ładowarek (${match[1]})`],
  [/^Could not load reservations \((\d+)\)$/, (match) => `Nie udało się wczytać rezerwacji (${match[1]})`],
  [/^Could not save the reservation \((\d+)\)$/, (match) => `Nie udało się zapisać rezerwacji (${match[1]})`],
  [/^Could not cancel the reservation \((\d+)\)$/, (match) => `Nie udało się anulować rezerwacji (${match[1]})`],
]

export function currentLanguage(): Language {
  const saved = localStorage.getItem('language')
  return saved === 'pl' ? 'pl' : 'en'
}

export function fuelLabel(language: Language, fuel: string): string {
  if (language === 'pl' && fuelPl[fuel]) {
    return fuelPl[fuel]
  }
  return fuel.charAt(0).toUpperCase() + fuel.slice(1)
}

export function cityLabel(language: Language, city: string): string {
  if (language === 'pl' && city === 'London') {
    return 'Londyn'
  }
  return city
}

function slotWord(count: number): string {
  if (count === 1) {
    return 'slot'
  }
  const mod10 = count % 10
  const mod100 = count % 100
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
    return 'sloty'
  }
  return 'slotów'
}

export function daySummary(language: Language, complete: boolean, slotCount: number): string {
  if (language === 'pl') {
    const slots = slotWord(slotCount)
    return complete ? `Pełna doba, ${slotCount} ${slots}` : `Niepełna doba, średnia z ${slotCount} ${slots}`
  }
  const slots = slotCount === 1 ? 'slot' : 'slots'
  return complete ? `Full day, ${slotCount} ${slots}` : `Partial day, average of ${slotCount} ${slots}`
}

export function localize(language: Language, message: string): string {
  if (language === 'en') {
    return message
  }
  const exact = exactPl[message]
  if (exact) {
    return exact
  }
  for (const [pattern, formatMatch] of patternPl) {
    const match = message.match(pattern)
    if (match) {
      return formatMatch(match)
    }
  }
  return message
}

type LanguageContextValue = {
  language: Language
  toggleLanguage: () => void
  localize: (message: string) => string
  formatDate: (date: Date, pattern: string) => string
}

const LanguageContext = createContext<LanguageContextValue | null>(null)

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<Language>(currentLanguage)

  useEffect(() => {
    document.documentElement.lang = language
  }, [language])

  function toggleLanguage() {
    const next: Language = language === 'pl' ? 'en' : 'pl'
    setLanguage(next)
    localStorage.setItem('language', next)
    document.documentElement.lang = next
  }

  const value: LanguageContextValue = {
    language,
    toggleLanguage,
    localize: (message) => localize(language, message),
    formatDate: (date, pattern) => format(date, pattern, language === 'pl' ? { locale: pl } : undefined),
  }

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
}

export function useI18n(): LanguageContextValue {
  const value = useContext(LanguageContext)
  if (!value) {
    throw new Error('useI18n must be used inside LanguageProvider')
  }
  return value
}
