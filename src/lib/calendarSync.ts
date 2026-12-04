import type { CalEntry } from './calendarEntries'
import { addDays } from './format'

export const TIME_ZONE = 'Europe/Madrid'
export const CALENDAR_NAME = 'Mudança'

export interface GEventTime {
  date?: string
  dateTime?: string
  timeZone?: string
}

export interface GEventBody {
  summary: string
  description?: string
  location?: string
  start: GEventTime
  end: GEventTime
  extendedProperties: { private: { mudancaKey: string; mudancaHash: string } }
}

export interface GEvent {
  id: string
  extendedProperties?: { private?: Record<string, string> }
}

/** El mínim de l'API de Google Calendar que necessita la sincronització (fàcil de simular als tests). */
export interface CalendarApi {
  calendarExists(calendarId: string): Promise<boolean>
  createCalendar(summary: string, timeZone: string): Promise<string>
  listEvents(calendarId: string): Promise<GEvent[]>
  insertEvent(calendarId: string, body: GEventBody): Promise<void>
  updateEvent(calendarId: string, eventId: string, body: GEventBody): Promise<void>
  deleteEvent(calendarId: string, eventId: string): Promise<void>
}

export interface SyncResult {
  calendarId: string
  created: number
  updated: number
  deleted: number
  unchanged: number
}

function hash(s: string) {
  let h = 5381
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0
  return (h >>> 0).toString(36)
}

function plusOneHour(hhmm: string) {
  const [h, m] = hhmm.split(':').map(Number)
  const total = Math.min(h * 60 + m + 60, 23 * 60 + 59)
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`
}

export function toGoogleEvent(e: CalEntry): GEventBody {
  const timed = !!e.start
  const end = e.end && e.start && e.end > e.start ? e.end : e.start && plusOneHour(e.start)
  const core = {
    summary: e.done ? `✅ ${e.title}` : e.title,
    description: [e.description, 'Creat des de l’app de la mudança.'].filter(Boolean).join('\n\n'),
    location: e.location || undefined,
    start: timed ? { dateTime: `${e.date}T${e.start}:00`, timeZone: TIME_ZONE } : { date: e.date },
    end: timed ? { dateTime: `${e.date}T${end}:00`, timeZone: TIME_ZONE } : { date: addDays(e.date, 1) },
  }
  return { ...core, extendedProperties: { private: { mudancaKey: e.key, mudancaHash: hash(JSON.stringify(core)) } } }
}

/** Hash de tot el que es sincronitzaria, per saber si hi ha canvis pendents. */
export const entriesHash = (entries: CalEntry[]) =>
  hash(entries.map((e) => toGoogleEvent(e).extendedProperties.private.mudancaHash + e.key).join('|'))

/**
 * Deixa el calendari "Mudança" de Google igual que les entrades de l'app:
 * crea les noves, actualitza les que han canviat i esborra les que ja no hi són.
 * Només toca esdeveniments creats per l'app (identificats per mudancaKey).
 */
export async function syncCalendar(
  api: CalendarApi,
  entries: CalEntry[],
  knownCalendarId?: string,
): Promise<SyncResult> {
  let calendarId = knownCalendarId
  if (!calendarId || !(await api.calendarExists(calendarId))) {
    calendarId = await api.createCalendar(CALENDAR_NAME, TIME_ZONE)
  }

  const existing = await api.listEvents(calendarId)
  const byKey = new Map<string, GEvent>()
  const toDelete: GEvent[] = []
  for (const ev of existing) {
    const key = ev.extendedProperties?.private?.mudancaKey
    if (!key || byKey.has(key)) toDelete.push(ev)
    else byKey.set(key, ev)
  }

  const result: SyncResult = { calendarId, created: 0, updated: 0, deleted: 0, unchanged: 0 }
  const wanted = new Set<string>()

  for (const entry of entries) {
    wanted.add(entry.key)
    const body = toGoogleEvent(entry)
    const current = byKey.get(entry.key)
    if (!current) {
      await api.insertEvent(calendarId, body)
      result.created++
    } else if (current.extendedProperties?.private?.mudancaHash !== body.extendedProperties.private.mudancaHash) {
      await api.updateEvent(calendarId, current.id, body)
      result.updated++
    } else {
      result.unchanged++
    }
  }

  for (const [key, ev] of byKey) if (!wanted.has(key)) toDelete.push(ev)
  for (const ev of toDelete) {
    await api.deleteEvent(calendarId, ev.id)
    result.deleted++
  }
  return result
}
