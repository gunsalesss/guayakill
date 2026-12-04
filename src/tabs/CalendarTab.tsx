import { ChevronLeft, ChevronRight, RefreshCw, Settings as Gear } from 'lucide-react'
import { useMemo, useState } from 'react'
import type { User } from 'firebase/auth'
import { useCalendarEntries, useSyncState } from '../components/panels'
import { Fab, TopBar, useUI } from '../components/ui'
import type { CalEntry } from '../lib/calendarEntries'
import { entriesHash } from '../lib/calendarSync'
import { daysUntil, longDay, monthTitle, parseDay, timeRange, toDay, today } from '../lib/format'
import { useStore } from '../lib/store'

const WEEKDAYS = ['Dl', 'Dt', 'Dc', 'Dj', 'Dv', 'Ds', 'Dg']

function MonthGrid({
  year,
  month,
  byDay,
  selected,
  moveDate,
  onSelect,
}: {
  year: number
  month: number
  byDay: Map<string, CalEntry[]>
  selected: string | null
  moveDate: string
  onSelect(day: string | null): void
}) {
  const first = new Date(year, month, 1)
  const offset = (first.getDay() + 6) % 7 // dilluns = 0
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const cells: (string | null)[] = Array.from({ length: offset }, () => null)
  for (let d = 1; d <= daysInMonth; d++) cells.push(toDay(new Date(year, month, d)))
  const t = today()

  return (
    <div className="month-grid" role="grid" aria-label={monthTitle(year, month)}>
      {WEEKDAYS.map((w) => (
        <div key={w} className="weekday">
          {w}
        </div>
      ))}
      {cells.map((day, i) => {
        if (!day) return <div key={`e${i}`} />
        const list = byDay.get(day) ?? []
        const cls = ['day', day === t && 'today', day === selected && 'selected', day === moveDate && 'move-day', day < t && 'past']
          .filter(Boolean)
          .join(' ')
        return (
          <button
            key={day}
            className={cls}
            aria-label={`${longDay(day)}${list.length ? `, ${list.length} esdeveniments` : ''}`}
            aria-pressed={day === selected}
            onClick={() => onSelect(day === selected ? null : day)}
          >
            <span>{parseDay(day).getDate()}</span>
            <span className="dots">
              {list.slice(0, 3).map((e) => (
                <i key={e.key} style={{ background: e.color }} />
              ))}
            </span>
            <span className="day-titles" aria-hidden>
              {list.slice(0, 3).map((e) => (
                <span key={e.key} className={e.done ? 'done' : ''} style={{ ['--c' as string]: e.color }}>
                  {e.start && <b>{e.start}</b>} {e.title}
                </span>
              ))}
              {list.length > 3 && <span className="more">+{list.length - 3} més</span>}
            </span>
          </button>
        )
      })}
    </div>
  )
}

function EntryRow({ e }: { e: CalEntry }) {
  const ui = useUI()
  return (
    <li>
      <button className={`entry ${e.done ? 'done' : ''}`} onClick={() => ui.open(e.ref)}>
        <span className="entry-bar" style={{ background: e.color }} />
        <span className="entry-time">{timeRange(e.start, e.end)}</span>
        <span className="entry-main">
          <span className="entry-title">{e.title}</span>
          <span className="entry-sub">{e.subtitle}</span>
        </span>
      </button>
    </li>
  )
}

export function CalendarTab({ user }: { user: User }) {
  const { settings } = useStore()
  const ui = useUI()
  const entries = useCalendarEntries()
  const sync = useSyncState(user.uid)
  const pendingSync = sync.lastHash !== entriesHash(entries)
  const now = parseDay(today())
  const [ym, setYm] = useState({ y: now.getFullYear(), m: now.getMonth() })
  const [selected, setSelected] = useState<string | null>(null)
  const [showPast, setShowPast] = useState(false)

  const byDay = useMemo(() => {
    const m = new Map<string, CalEntry[]>()
    for (const e of entries) m.set(e.date, [...(m.get(e.date) ?? []), e])
    return m
  }, [entries])

  const t = today()
  const visible = selected
    ? entries.filter((e) => e.date === selected)
    : entries.filter((e) => showPast || e.date >= t)
  const groups = new Map<string, CalEntry[]>()
  for (const e of visible) groups.set(e.date, [...(groups.get(e.date) ?? []), e])
  const pastCount = entries.filter((e) => e.date < t).length
  const left = daysUntil(settings.moveDate)

  const shift = (d: number) =>
    setYm(({ y, m }) => {
      const n = new Date(y, m + d, 1)
      return { y: n.getFullYear(), m: n.getMonth() }
    })

  return (
    <>
      <TopBar title="Calendari">
        <button className="icon-btn" onClick={() => ui.openPanel('sync')} aria-label="Sincronitzar amb Google Calendar">
          <RefreshCw size={20} />
          {pendingSync && <span className="dot-badge" />}
        </button>
        <button className="icon-btn" onClick={() => ui.openPanel('settings')} aria-label="Configuració">
          <Gear size={20} />
        </button>
      </TopBar>
      <main className="content cal-layout">
        <div className="cal-month">
        {left >= 0 && (
          <p className="move-banner">
            {left === 0 ? 'Avui és el dia de la mudança!' : `Mudança: ${longDay(settings.moveDate)}`}
          </p>
        )}
        <section className="card">
          <div className="month-head">
            <button className="icon-btn" onClick={() => shift(-1)} aria-label="Mes anterior">
              <ChevronLeft size={20} />
            </button>
            <h2>{monthTitle(ym.y, ym.m)}</h2>
            <button className="icon-btn" onClick={() => shift(1)} aria-label="Mes següent">
              <ChevronRight size={20} />
            </button>
          </div>
          <MonthGrid
            year={ym.y}
            month={ym.m}
            byDay={byDay}
            selected={selected}
            moveDate={settings.moveDate}
            onSelect={setSelected}
          />
        </section>
        </div>

        <div className="cal-agenda">
        <div className="section-head">
          <h2>{selected ? longDay(selected) : 'Pendents'}</h2>
          {selected ? (
            <button className="link-btn" onClick={() => setSelected(null)}>
              Veure tots
            </button>
          ) : (
            pastCount > 0 && (
              <button className="link-btn" onClick={() => setShowPast((s) => !s)}>
                {showPast ? 'Amagar passats' : `Mostrar passats (${pastCount})`}
              </button>
            )
          )}
        </div>

        {visible.length === 0 && (
          <p className="empty">{selected ? 'Res aquest dia.' : 'No hi ha res pendent. 🎉'}</p>
        )}
        {[...groups].map(([day, list]) => (
          <section key={day} className="day-group">
            {!selected && <h3>{longDay(day)}</h3>}
            <ul className="entries">
              {list.map((e) => (
                <EntryRow key={e.key} e={e} />
              ))}
            </ul>
          </section>
        ))}
        </div>
      </main>
      <Fab label="Nou esdeveniment" onClick={() => ui.open({ type: 'event', date: selected ?? undefined })} />
    </>
  )
}
