import type { Gestio, MoveEvent, Purchase, Task, When } from './types'

export type EntryKind = 'task' | 'delivery' | 'assembly' | 'event'

/** Un element amb data que es mostra al calendari i es sincronitza amb Google Calendar. */
export interface CalEntry {
  key: string
  kind: EntryKind
  title: string
  subtitle: string
  color: string
  date: string
  start?: string
  end?: string
  description?: string
  location?: string
  done: boolean
  ref: { type: 'task' | 'purchase' | 'event'; id: string }
}

export const KIND_COLORS: Record<Exclude<EntryKind, 'task'>, string> = {
  delivery: '#c2410c',
  assembly: '#a16207',
  event: '#2f6b4f',
}

const timeOf = (w: When) => ({ date: w.date!, start: w.start || undefined, end: w.end || undefined })

export function buildEntries(data: {
  gestions: Gestio[]
  tasks: Task[]
  purchases: Purchase[]
  events: MoveEvent[]
}): CalEntry[] {
  const gestioById = new Map(data.gestions.map((g) => [g.id, g]))
  const out: CalEntry[] = []

  for (const t of data.tasks) {
    if (!t.date) continue
    const g = gestioById.get(t.gestioId)
    out.push({
      key: `task:${t.id}`,
      kind: 'task',
      title: t.title,
      subtitle: g ? g.name : 'Gestió',
      color: g?.color ?? '#64748b',
      ...timeOf(t),
      description: [g && `Gestió: ${g.name}${g.provider ? ` (${g.provider})` : ''}`, t.notes]
        .filter(Boolean)
        .join('\n'),
      done: t.status === 'done',
      ref: { type: 'task', id: t.id },
    })
  }

  for (const p of data.purchases) {
    const label = p.store ? `${p.name} (${p.store})` : p.name
    if (p.delivery?.date)
      out.push({
        key: `purchase:${p.id}:delivery`,
        kind: 'delivery',
        title: `Entrega: ${label}`,
        subtitle: 'Compra · entrega',
        color: KIND_COLORS.delivery,
        ...timeOf(p.delivery),
        description: p.notes,
        done: false,
        ref: { type: 'purchase', id: p.id },
      })
    if (p.assembly?.date)
      out.push({
        key: `purchase:${p.id}:assembly`,
        kind: 'assembly',
        title: `Muntatge: ${label}`,
        subtitle: 'Compra · muntatge',
        color: KIND_COLORS.assembly,
        ...timeOf(p.assembly),
        description: p.notes,
        done: false,
        ref: { type: 'purchase', id: p.id },
      })
  }

  for (const e of data.events) {
    if (!e.date) continue
    out.push({
      key: `event:${e.id}`,
      kind: 'event',
      title: e.title,
      subtitle: 'Esdeveniment',
      color: KIND_COLORS.event,
      ...timeOf(e),
      description: e.notes,
      location: e.location,
      done: false,
      ref: { type: 'event', id: e.id },
    })
  }

  return out.sort(
    (a, b) => a.date.localeCompare(b.date) || (a.start ?? '').localeCompare(b.start ?? '') || a.title.localeCompare(b.title),
  )
}
