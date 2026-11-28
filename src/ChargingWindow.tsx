import { format, parseISO } from 'date-fns'
import { type FormEvent, useEffect, useState } from 'react'
import { chargingHoursMessage, getChargers, getChargingWindow } from './api'
import type { Charger, OptimalWindow } from './types'

function localTime(value: string): string {
  return format(parseISO(value), 'd MMMM yyyy, HH:mm')
}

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

function chargerPlace(charger: Charger): string {
  return charger.city ? `${charger.location}, ${charger.city}` : charger.location
}

export function ChargingWindow() {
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
      <h2>Charging window</h2>
      <form onSubmit={onSubmit} noValidate>
        <label>
          Hours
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
          Only a time I can book
        </label>
        <label>
          City
          <select value={city} disabled={!bookable} onChange={(event) => setCity(event.target.value)}>
            <option value="">All</option>
            {cities.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" disabled={loading}>
          {loading ? 'Looking…' : 'Find window'}
        </button>
      </form>
      <p className="hint">Covers today and tomorrow only. Later bookings stay manual.</p>
      {error && <p className="error">{error}</p>}
      {result && (
        <div className="window-result">
          <p>
            {localTime(result.start)} – {localTime(result.end)}
          </p>
          <p>Clean energy: {result.cleanShare.toFixed(1)}%</p>
          <p className="status">{format(parseISO(result.start), 'zzz')}</p>
          {free.length > 0 && (
            <>
              <p>Free chargers</p>
              <ul>
                {free.map((charger) => (
                  <li key={charger.id}>
                    {charger.name} · {chargerPlace(charger)}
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
