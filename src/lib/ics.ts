import type { CalEntry } from './calendarEntries'
import { addDays } from './format'

const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/[,;]/g, (m) => `\\${m}`)
const compact = (day: string) => day.replace(/-/g, '')

/** Fitxer .ics amb tots els esdeveniments (alternativa sense configuració a la sincronització). */
export function buildIcs(entries: CalEntry[]) {
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '')
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Mudança//CA', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:Mudança']
  for (const e of entries) {
    lines.push('BEGIN:VEVENT', `UID:${e.key}@mudanca`, `DTSTAMP:${stamp}`, `SUMMARY:${esc(e.title)}`)
    if (e.start) {
      const end = e.end && e.end > e.start ? e.end : e.start
      lines.push(
        `DTSTART;TZID=Europe/Madrid:${compact(e.date)}T${e.start.replace(':', '')}00`,
        `DTEND;TZID=Europe/Madrid:${compact(e.date)}T${end.replace(':', '')}00`,
      )
    } else {
      lines.push(`DTSTART;VALUE=DATE:${compact(e.date)}`, `DTEND;VALUE=DATE:${compact(addDays(e.date, 1))}`)
    }
    if (e.description) lines.push(`DESCRIPTION:${esc(e.description)}`)
    if (e.location) lines.push(`LOCATION:${esc(e.location)}`)
    lines.push('END:VEVENT')
  }
  lines.push('END:VCALENDAR')
  return lines.join('\r\n')
}

export function downloadIcs(entries: CalEntry[]) {
  const url = URL.createObjectURL(new Blob([buildIcs(entries)], { type: 'text/calendar' }))
  const a = document.createElement('a')
  a.href = url
  a.download = 'mudanca.ics'
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
