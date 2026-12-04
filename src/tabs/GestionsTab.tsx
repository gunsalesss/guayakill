import {
  DndContext,
  DragOverlay,
  MouseSensor,
  TouchSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core'
import { CalendarDays, Euro, ListChecks, Plus, Settings as Gear } from 'lucide-react'
import { useState } from 'react'
import { Fab, TopBar, useUI } from '../components/ui'
import { euro, shortDay } from '../lib/format'
import { moveTask, useStore } from '../lib/store'
import { TASK_STATUSES, type Gestio, type Task, type TaskStatus } from '../lib/types'

function TaskCard({ task, gestio, cost, overlay }: { task: Task; gestio?: Gestio; cost: number; overlay?: boolean }) {
  return (
    <div className={`task-card ${overlay ? 'overlay' : ''}`} style={{ borderLeftColor: gestio?.color }}>
      <span className="task-gestio" style={{ color: gestio?.color }}>
        {gestio?.name ?? '—'}
      </span>
      <span className="task-title">{task.title}</span>
      {(task.date || cost > 0) && (
        <span className="task-meta">
          {task.date && (
            <span>
              <CalendarDays size={12} /> {shortDay(task.date)}
              {task.start ? ` ${task.start}` : ''}
            </span>
          )}
          {cost > 0 && (
            <span>
              <Euro size={12} /> {euro(cost)}
            </span>
          )}
        </span>
      )}
    </div>
  )
}

function DraggableTask(props: { task: Task; gestio?: Gestio; cost: number }) {
  const ui = useUI()
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: props.task.id })
  return (
    <li
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      data-task-id={props.task.id}
      className={isDragging ? 'dragging' : ''}
      onClick={() => ui.open({ type: 'task', id: props.task.id })}
      aria-label={`${props.task.title} (${props.gestio?.name ?? ''})`}
    >
      <TaskCard {...props} />
    </li>
  )
}

function Column({
  status,
  label,
  children,
  count,
  onAdd,
}: {
  status: TaskStatus
  label: string
  count: number
  children: React.ReactNode
  onAdd(): void
}) {
  const { setNodeRef, isOver } = useDroppable({ id: status })
  return (
    <section ref={setNodeRef} className={`kanban-col col-${status} ${isOver ? 'over' : ''}`} data-status={status} aria-label={label}>
      <header>
        <span>{label}</span>
        <span className="count">{count}</span>
      </header>
      <ul>{children}</ul>
      <button className="col-add" onClick={onAdd} aria-label={`Afegir tasca a ${label}`}>
        <Plus size={14} />
      </button>
    </section>
  )
}

export function GestionsTab() {
  const { gestions, tasks, expenses } = useStore()
  const ui = useUI()
  const [filter, setFilter] = useState<string | null>(null)
  const [activeId, setActiveId] = useState<string | null>(null)
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 8 } }),
  )

  const gestioById = new Map(gestions.map((g) => [g.id, g]))
  const gestioOrder = new Map(gestions.map((g, i) => [g.id, i]))
  const costByTask = new Map<string, number>()
  for (const e of expenses) if (e.refType === 'task' && e.refId) costByTask.set(e.refId, (costByTask.get(e.refId) ?? 0) + e.amount)

  const visible = tasks
    .filter((t) => !filter || t.gestioId === filter)
    .sort((a, b) => (gestioOrder.get(a.gestioId) ?? 99) - (gestioOrder.get(b.gestioId) ?? 99) || a.order - b.order)

  const progress = (g: Gestio) => {
    const list = tasks.filter((t) => t.gestioId === g.id)
    return `${list.filter((t) => t.status === 'done').length}/${list.length}`
  }

  function onDragEnd(e: DragEndEvent) {
    setActiveId(null)
    const task = tasks.find((t) => t.id === e.active.id)
    const status = e.over?.id as TaskStatus | undefined
    if (task && status && task.status !== status) moveTask(task.id, status)
  }

  const active = activeId ? tasks.find((t) => t.id === activeId) : undefined

  return (
    <>
      <TopBar title="Gestions">
        <button className="icon-btn" onClick={() => ui.openPanel('gestions')} aria-label="Editar gestions">
          <ListChecks size={20} />
        </button>
        <button className="icon-btn" onClick={() => ui.openPanel('settings')} aria-label="Configuració">
          <Gear size={20} />
        </button>
      </TopBar>
      <main className="content kanban-page">
        <div className="chips" role="tablist" aria-label="Filtrar per gestió">
          <button role="tab" aria-selected={!filter} className={!filter ? 'chip active' : 'chip'} onClick={() => setFilter(null)}>
            Totes
          </button>
          {gestions.map((g) => (
            <button
              key={g.id}
              role="tab"
              aria-selected={filter === g.id}
              className={filter === g.id ? 'chip active' : 'chip'}
              style={{ ['--chip' as string]: g.color }}
              onClick={() => setFilter(filter === g.id ? null : g.id)}
            >
              <i style={{ background: g.color }} />
              {g.name}
              <small>{progress(g)}</small>
            </button>
          ))}
          <button className="chip add" onClick={() => ui.openPanel('gestions')} aria-label="Afegir gestió">
            <Plus size={14} />
          </button>
        </div>
        {filter && gestioById.get(filter)?.provider && (
          <p className="muted small filter-info">Proveïdor: {gestioById.get(filter)!.provider}</p>
        )}

        <DndContext
          sensors={sensors}
          onDragStart={(e: DragStartEvent) => setActiveId(String(e.active.id))}
          onDragEnd={onDragEnd}
          onDragCancel={() => setActiveId(null)}
        >
          <div className="kanban">
            {TASK_STATUSES.map((s) => {
              const list = visible.filter((t) => t.status === s.id)
              return (
                <Column
                  key={s.id}
                  status={s.id}
                  label={s.label}
                  count={list.length}
                  onAdd={() => ui.open({ type: 'task', status: s.id, gestioId: filter ?? undefined })}
                >
                  {list.map((t) => (
                    <DraggableTask key={t.id} task={t} gestio={gestioById.get(t.gestioId)} cost={costByTask.get(t.id) ?? 0} />
                  ))}
                </Column>
              )
            })}
          </div>
          <DragOverlay dropAnimation={null}>
            {active && (
              <TaskCard task={active} gestio={gestioById.get(active.gestioId)} cost={costByTask.get(active.id) ?? 0} overlay />
            )}
          </DragOverlay>
        </DndContext>
        <p className="hint muted small">Arrossega una tasca per canviar-ne l’estat. Toca-la per editar-la o afegir-hi costos.</p>
      </main>
      <Fab label="Nova tasca" onClick={() => ui.open({ type: 'task', gestioId: filter ?? undefined })} />
    </>
  )
}
