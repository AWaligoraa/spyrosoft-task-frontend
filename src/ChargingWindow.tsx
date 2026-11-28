import { format, parseISO } from 'date-fns'
import { type FormEvent, useState } from 'react'
import { chargingHoursMessage, getChargingWindow } from './api'
import type { OptimalWindow } from './types'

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

export function ChargingWindow() {
  const [hours, setHours] = useState('2')
  const [result, setResult] = useState<OptimalWindow | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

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
    getChargingWindow(parsed)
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
        <button type="submit" disabled={loading}>
          {loading ? 'Looking…' : 'Find window'}
        </button>
      </form>
      {error && <p className="error">{error}</p>}
      {result && (
        <div className="window-result">
          <p>
            {localTime(result.start)} – {localTime(result.end)}
          </p>
          <p>Clean energy: {result.cleanShare.toFixed(1)}%</p>
          <p className="status">{format(parseISO(result.start), 'zzz')}</p>
        </div>
      )}
    </section>
  )
}
