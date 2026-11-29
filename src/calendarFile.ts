import type { Reservation } from './types'

function icsInstant(iso: string): string {
  return new Date(iso).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z')
}

function icsText(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;')
}

export function calendarFile(reservations: Reservation[], places: string[]): string {
  const stamped = icsInstant(new Date().toISOString())
  const events = reservations.map((reservation, index) => {
    const place = places[index] ?? reservation.charger.location
    return [
      'BEGIN:VEVENT',
      `UID:reservation-${reservation.id}@energy-mix`,
      `DTSTAMP:${stamped}`,
      `DTSTART:${icsInstant(reservation.startsAt)}`,
      `DTEND:${icsInstant(reservation.endsAt)}`,
      `SUMMARY:${icsText(`${reservation.charger.name} · ${place}`)}`,
      `DESCRIPTION:${icsText(reservation.userName)}`,
      'END:VEVENT',
    ].join('\r\n')
  })
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Energy mix//Reservations//EN', ...events, 'END:VCALENDAR'].join('\r\n')
}

export function downloadCalendar(filename: string, content: string) {
  const file = new Blob([content], { type: 'text/calendar;charset=utf-8' })
  const url = URL.createObjectURL(file)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}
