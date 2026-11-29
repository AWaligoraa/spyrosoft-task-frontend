import { addDays, addHours, format, parseISO, startOfDay, startOfHour, startOfWeek } from 'date-fns'
import { type FormEvent, useEffect, useState } from 'react'
import { cancelReservation, chargingHoursMessage, createReservation, getChargers, getReservations } from './api'
import { calendarFile, downloadCalendar } from './calendarFile'
import { cityLabel, useI18n, type Language } from './i18n'
import type { Charger, Reservation } from './types'

const chargerColors = ['#16a34a', '#0284c7', '#ea580c', '#7c3aed', '#ca8a04']

function defaultStart(): string {
  return format(addHours(startOfHour(new Date()), 1), "yyyy-MM-dd'T'HH:mm")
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

function chargerPlace(charger: Charger, language: Language): string {
  return charger.city ? `${charger.location}, ${cityLabel(language, charger.city)}` : charger.location
}

function byStart(a: Reservation, b: Reservation): number {
  return parseISO(a.startsAt).getTime() - parseISO(b.startsAt).getTime()
}

function coversDay(reservation: Reservation, day: Date): boolean {
  const start = parseISO(reservation.startsAt)
  const end = parseISO(reservation.endsAt)
  return start < addDays(startOfDay(day), 1) && end > startOfDay(day)
}

function timeRange(reservation: Reservation, formatDate: (date: Date, pattern: string) => string): string {
  const start = parseISO(reservation.startsAt)
  const end = parseISO(reservation.endsAt)
  if (format(start, 'yyyy-MM-dd') === format(end, 'yyyy-MM-dd')) {
    return `${formatDate(start, 'd MMM yyyy, HH:mm')}–${formatDate(end, 'HH:mm')}`
  }
  return `${formatDate(start, 'd MMM yyyy, HH:mm')} – ${formatDate(end, 'd MMM yyyy, HH:mm')}`
}

function blockTime(reservation: Reservation, formatDate: (date: Date, pattern: string) => string): string {
  const start = parseISO(reservation.startsAt)
  const end = parseISO(reservation.endsAt)
  if (format(start, 'yyyy-MM-dd') === format(end, 'yyyy-MM-dd')) {
    return `${formatDate(start, 'HH:mm')}–${formatDate(end, 'HH:mm')}`
  }
  return `${formatDate(start, 'd MMM HH:mm')} – ${formatDate(end, 'd MMM HH:mm')}`
}

export function Reservations() {
  const { language, localize, formatDate } = useI18n()
  const [chargers, setChargers] = useState<Charger[]>([])
  const [reservations, setReservations] = useState<Reservation[]>([])
  const [ready, setReady] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [chargerId, setChargerId] = useState('')
  const [name, setName] = useState('')
  const [startsAt, setStartsAt] = useState(defaultStart)
  const [hours, setHours] = useState('2')
  const [actionError, setActionError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [weekStart, setWeekStart] = useState(() => startOfWeek(new Date(), { weekStartsOn: 1 }))

  useEffect(() => {
    let ignore = false
    Promise.all([getChargers(), getReservations()])
      .then(([loadedChargers, loadedReservations]) => {
        if (ignore) {
          return
        }
        setChargers(loadedChargers)
        setReservations(loadedReservations)
        if (loadedChargers.length > 0) {
          setChargerId(String(loadedChargers[0].id))
        }
        setReady(true)
      })
      .catch((caught: Error) => {
        if (!ignore) {
          setLoadError(caught.message)
        }
      })
    return () => {
      ignore = true
    }
  }, [])

  function colorFor(charger: Charger): string {
    const index = chargers.findIndex((item) => item.id === charger.id)
    return chargerColors[(index < 0 ? 0 : index) % chargerColors.length]
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    const parsedHours = validHours(hours)
    const start = new Date(startsAt)
    if (chargerId === '') {
      setActionError('Choose a charger')
      return
    }
    if (name.trim() === '') {
      setActionError('Name is required')
      return
    }
    if (parsedHours === null) {
      setActionError(chargingHoursMessage)
      return
    }
    if (Number.isNaN(start.getTime())) {
      setActionError('Choose a start time')
      return
    }
    if (start.getTime() < Date.now()) {
      setActionError('Reservation cannot start in the past')
      return
    }

    setSaving(true)
    setActionError(null)
    try {
      await createReservation({
        chargerId: Number(chargerId),
        userName: name.trim(),
        startsAt: start.toISOString(),
        hours: parsedHours,
      })
      setReservations(await getReservations())
      setWeekStart(startOfWeek(start, { weekStartsOn: 1 }))
    } catch (caught) {
      setActionError(caught instanceof Error ? caught.message : 'Could not save the reservation')
    } finally {
      setSaving(false)
    }
  }

  async function onCancel(id: number) {
    setActionError(null)
    try {
      await cancelReservation(id)
      setReservations(await getReservations())
    } catch (caught) {
      setActionError(caught instanceof Error ? caught.message : 'Could not cancel the reservation')
    }
  }

  if (loadError) {
    return (
      <section className="reservations">
        <h2>{language === 'pl' ? 'Rezerwacje' : 'Reservations'}</h2>
        <p className="error">{localize(loadError)}</p>
      </section>
    )
  }
  if (!ready) {
    return (
      <section className="reservations">
        <h2>{language === 'pl' ? 'Rezerwacje' : 'Reservations'}</h2>
        <p className="status">{language === 'pl' ? 'Wczytywanie rezerwacji…' : 'Loading reservations…'}</p>
      </section>
    )
  }

  const days = Array.from({ length: 7 }, (_, index) => addDays(weekStart, index))
  const booked = [...reservations].sort(byStart)

  return (
    <section className="reservations">
      <h2>{language === 'pl' ? 'Rezerwacje' : 'Reservations'}</h2>
      <form className="reservation-form" onSubmit={onSubmit} noValidate>
        <label>
          {language === 'pl' ? 'Ładowarka' : 'Charger'}
          <select value={chargerId} onChange={(event) => setChargerId(event.target.value)}>
            {chargers.map((charger) => (
              <option key={charger.id} value={charger.id}>
                {charger.name} · {chargerPlace(charger, language)}
              </option>
            ))}
          </select>
        </label>
        <label>
          {language === 'pl' ? 'Imię' : 'Name'}
          <input
            type="text"
            maxLength={100}
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </label>
        <label>
          {language === 'pl' ? 'Start' : 'Starts'}
          <input
            type="datetime-local"
            value={startsAt}
            onChange={(event) => setStartsAt(event.target.value)}
          />
        </label>
        <label>
          {language === 'pl' ? 'Godziny' : 'Hours'}
          <input
            type="number"
            inputMode="numeric"
            value={hours}
            onChange={(event) => setHours(event.target.value)}
          />
        </label>
        <button type="submit" disabled={saving}>
          {saving ? (language === 'pl' ? 'Zapisuję…' : 'Saving…') : language === 'pl' ? 'Rezerwuj' : 'Book'}
        </button>
      </form>
      {actionError && <p className="error">{localize(actionError)}</p>}

      <div className="week-nav">
        <button type="button" className="quiet" onClick={() => setWeekStart(addDays(weekStart, -7))}>
          {language === 'pl' ? 'Poprzedni tydzień' : 'Previous week'}
        </button>
        <p>
          {formatDate(weekStart, 'd MMM')} – {formatDate(addDays(weekStart, 6), 'd MMM yyyy')}
        </p>
        <button type="button" className="quiet" onClick={() => setWeekStart(addDays(weekStart, 7))}>
          {language === 'pl' ? 'Następny tydzień' : 'Next week'}
        </button>
      </div>
      <div className="calendar">
        {days.map((day) => {
          const dayBookings = booked.filter((reservation) => coversDay(reservation, day))
          return (
            <div className="calendar-day" key={day.toISOString()}>
              <h3>{formatDate(day, 'EEE d')}</h3>
              {dayBookings.length === 0 && <p className="status">{language === 'pl' ? 'Wolne' : 'Free'}</p>}
              {dayBookings.map((reservation) => (
                <article
                  className="booking"
                  key={reservation.id}
                  style={{ borderColor: colorFor(reservation.charger) }}
                >
                  <p>{blockTime(reservation, formatDate)}</p>
                  <p>{reservation.charger.name}</p>
                  <p>{reservation.userName}</p>
                </article>
              ))}
            </div>
          )
        })}
      </div>

      <div className="section-heading">
        <h3>{language === 'pl' ? 'Zarezerwowane terminy' : 'Booked times'}</h3>
        {booked.length > 0 && (
          <button
            type="button"
            className="quiet"
            onClick={() =>
              downloadCalendar(
                'reservations.ics',
                calendarFile(
                  booked,
                  booked.map((reservation) => chargerPlace(reservation.charger, language)),
                ),
              )
            }
          >
            {language === 'pl' ? 'Eksportuj kalendarz' : 'Export calendar'}
          </button>
        )}
      </div>
      {booked.length === 0 && (
        <p className="status">{language === 'pl' ? 'Nie ma jeszcze rezerwacji.' : 'No reservations yet.'}</p>
      )}
      <ul className="reservation-list">
        {booked.map((reservation) => (
          <li key={reservation.id}>
            <div>
              <strong>{reservation.charger.name}</strong>
              <span>{chargerPlace(reservation.charger, language)}</span>
              <span>{timeRange(reservation, formatDate)}</span>
              <span>{reservation.userName}</span>
            </div>
            <button type="button" className="quiet" onClick={() => onCancel(reservation.id)}>
              {language === 'pl' ? 'Anuluj' : 'Cancel'}
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
