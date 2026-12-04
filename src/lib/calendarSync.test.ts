import { describe, expect, it } from 'vitest'
import { buildEntries } from './calendarEntries'
import { syncCalendar, type CalendarApi, type GEvent, type GEventBody } from './calendarSync'
import { seedEvents, seedGestions, seedPurchases, seedTasks } from './seed'

/** Google Calendar en memòria. */
function fakeApi() {
  const calendars = new Map<string, Map<string, GEventBody>>()
  let n = 0
  const calls: string[] = []
  const api: CalendarApi = {
    async calendarExists(id) {
      return calendars.has(id)
    },
    async createCalendar(summary) {
      const id = `cal-${++n}`
      calendars.set(id, new Map())
      calls.push(`createCalendar ${summary}`)
      return id
    },
    async listEvents(id) {
      return [...calendars.get(id)!].map(([eid, b]): GEvent => ({ id: eid, extendedProperties: b.extendedProperties }))
    },
    async insertEvent(id, body) {
      calendars.get(id)!.set(`ev-${++n}`, body)
      calls.push(`insert ${body.summary}`)
    },
    async updateEvent(id, eid, body) {
      calendars.get(id)!.set(eid, body)
      calls.push(`update ${body.summary}`)
    },
    async deleteEvent(id, eid) {
      calendars.get(id)!.delete(eid)
      calls.push(`delete ${eid}`)
    },
  }
  return { api, calendars, calls }
}

const seed = { gestions: seedGestions, tasks: seedTasks, purchases: seedPurchases, events: seedEvents }

describe('buildEntries', () => {
  it('inclou les dates de les compres, les tasques amb data i els esdeveniments', () => {
    const titles = buildEntries(seed).map((e) => `${e.date} ${e.start ?? '--'} ${e.title}`)
    expect(titles).toEqual([
      '2026-12-10 -- Entrega: Armari (IKEA)',
      '2026-12-14 -- Muntatge: Armari (IKEA)',
      '2026-12-22 -- Dia de la mudança',
      '2026-12-22 08:00 Permís ocupació via pública · c/ Guayaquil',
      '2026-12-22 12:00 Permís ocupació via pública · Camí Roma',
      '2026-12-23 09:00 Instal·lació de la fibra',
    ])
  })
})

describe('syncCalendar', () => {
  it('crea el calendari i els esdeveniments, i després només actualitza el que canvia', async () => {
    const { api, calendars, calls } = fakeApi()
    const entries = buildEntries(seed)

    const first = await syncCalendar(api, entries)
    expect(first).toMatchObject({ created: 6, updated: 0, deleted: 0 })
    expect(calls[0]).toBe('createCalendar Mudança')
    const cal = calendars.get(first.calendarId)!
    const fibra = [...cal.values()].find((b) => b.summary === 'Instal·lació de la fibra')!
    expect(fibra.start).toEqual({ dateTime: '2026-12-23T09:00:00', timeZone: 'Europe/Madrid' })
    const entrega = [...cal.values()].find((b) => b.summary.startsWith('Entrega'))!
    expect(entrega.start).toEqual({ date: '2026-12-10' })
    expect(entrega.end).toEqual({ date: '2026-12-11' })

    // Sense canvis: no es toca res
    const second = await syncCalendar(api, entries, first.calendarId)
    expect(second).toMatchObject({ created: 0, updated: 0, deleted: 0, unchanged: 6 })

    // Canvi de data del muntatge, una compra nova i un esdeveniment eliminat
    const changed = buildEntries({
      ...seed,
      events: [],
      purchases: [
        { ...seedPurchases[0], assembly: { date: '2026-12-15', start: '10:00' } },
        { id: 'rentadora', name: 'Rentadora', category: 'electro', bought: true, delivery: { date: '2026-12-21' }, createdAt: 2 },
      ],
    })
    const third = await syncCalendar(api, changed, first.calendarId)
    expect(third).toMatchObject({ created: 1, updated: 1, deleted: 1, unchanged: 4 })
    const muntatge = [...cal.values()].find((b) => b.summary.startsWith('Muntatge'))!
    expect(muntatge.start).toEqual({ dateTime: '2026-12-15T10:00:00', timeZone: 'Europe/Madrid' })
    expect(muntatge.end).toEqual({ dateTime: '2026-12-15T11:00:00', timeZone: 'Europe/Madrid' })
    expect(cal.size).toBe(6)
  })

  it('torna a crear el calendari si l’usuari l’ha esborrat de Google', async () => {
    const { api } = fakeApi()
    const r = await syncCalendar(api, buildEntries(seed), 'cal-que-ja-no-existeix')
    expect(r.calendarId).not.toBe('cal-que-ja-no-existeix')
    expect(r.created).toBe(6)
  })
})
