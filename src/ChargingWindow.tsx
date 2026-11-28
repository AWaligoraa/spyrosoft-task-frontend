import { parseISO } from 'date-fns'
import { type FormEvent, useEffect, useState } from 'react'
import { chargingHoursMessage, getChargers, getChargingWindow } from './api'
import { cityLabel, useI18n, type Language } from './i18n'
import type { Charger, OptimalWindow } from './types'

function validHours(value: string): number | null {
  if (!/^\d+$/.test(value)) {
    return null
  }
  const hours = Number(value)
  if (hours < 1 || hours > 6) {
    return null
  }
  return hours
}

function chargerPlace(charger: Charger, language: Language): string {
  return charger.city ? `${charger.location}, ${cityLabel(language, charger.city)}` : charger.location
}

export function ChargingWindow() {
  const { language, localize, formatDate } = useI18n()
  const [hours, setHours] = useState('2')
  const [bookable, setBookable] = useState(false)
  const [city, setCity] = useState('')
  const [chargers, setChargers] = useState<Charger[]>([])
  const [result, setResult] = useState<OptimalWindow | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    let ignore = false
    getChargers()
      .then((loaded) => {
        if (!ignore) {
          setChargers(loaded)
        }
      })
      .catch(() => {
        if (!ignore) {
          setChargers([])
        }
      })
    return () => {
      ignore = true
    }
  }, [])

  const cities = [...new Set(chargers.flatMap((charger) => (charger.city ? [charger.city] : [])))].sort()

  function onSubmit(event: FormEvent) {
    event.preventDefault()
    const parsed = validHours(hours)
    if (parsed === null) {
      setResult(null)
      setError(chargingHoursMessage)
      return
    }

    setLoading(true)
    setError(null)
    getChargingWindow(parsed, bookable, city)
      .then((window) => {
        setResult(window)
      })
      .catch((caught: Error) => {
        setResult(null)
        setError(caught.message)
      })
      .finally(() => {
        setLoading(false)
      })
  }

  const free = result?.availableChargers ?? []

  return (
    <section className="window">
      <h2>{language === 'pl' ? 'Okno ładowania' : 'Charging window'}</h2>
      <form onSubmit={onSubmit} noValidate>
        <label>
          {language === 'pl' ? 'Godziny' : 'Hours'}
          <input
            type="number"
            inputMode="numeric"
            value={hours}
            onChange={(event) => setHours(event.target.value)}
          />
        </label>
        <label className="check">
          <input
            type="checkbox"
            checked={bookable}
            onChange={(event) => setBookable(event.target.checked)}
          />
          {language === 'pl' ? 'Tylko termin, który mogę zarezerwować' : 'Only a time I can book'}
        </label>
        <label>
          {language === 'pl' ? 'Miasto' : 'City'}
          <select value={city} disabled={!bookable} onChange={(event) => setCity(event.target.value)}>
            <option value="">{language === 'pl' ? 'Wszystkie' : 'All'}</option>
            {cities.map((name) => (
              <option key={name} value={name}>
                {cityLabel(language, name)}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" disabled={loading}>
          {loading
            ? language === 'pl'
              ? 'Szukam…'
              : 'Looking…'
            : language === 'pl'
              ? 'Znajdź okno'
              : 'Find window'}
        </button>
      </form>
      <p className="hint">
        {language === 'pl'
          ? 'Obejmuje tylko dziś i jutro. Późniejsze rezerwacje wybierasz ręcznie.'
          : 'Covers today and tomorrow only. Later bookings stay manual.'}
      </p>
      {error && <p className="error">{localize(error)}</p>}
      {result && (
        <div className="window-result">
          <p>
            {formatDate(parseISO(result.start), 'd MMMM yyyy, HH:mm')} –{' '}
            {formatDate(parseISO(result.end), 'd MMMM yyyy, HH:mm')}
          </p>
          <p>
            {language === 'pl' ? 'Czysta energia' : 'Clean energy'}: {result.cleanShare.toFixed(1)}%
          </p>
          <p className="status">{formatDate(parseISO(result.start), 'zzz')}</p>
          {free.length > 0 && (
            <>
              <p>{language === 'pl' ? 'Wolne ładowarki' : 'Free chargers'}</p>
              <ul>
                {free.map((charger) => (
                  <li key={charger.id}>
                    {charger.name} · {chargerPlace(charger, language)}
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}
    </section>
  )
}
