import { useRef, useState } from 'react'
import { parseAmount, whenError } from '../lib/format'
import {
  deleteExpense,
  deleteWithExpenses,
  newId,
  saveEvent,
  saveExpense,
  savePurchase,
  saveTask,
  useStore,
} from '../lib/store'
import {
  PURCHASE_CATEGORIES,
  TASK_STATUSES,
  type DetailRef,
  type Expense,
  type MoveEvent,
  type Purchase,
  type RefType,
  type Task,
} from '../lib/types'
import { ExpensesEditor, payerOptions, WhenFields, type ExpenseDraftHandle, type NewExpense } from './fields'
import { Field, Segmented, Sheet } from './ui'

/**
 * Costos d'un element: si l'element ja existeix es desen a l'instant;
 * si és nou, es guarden en local i es desen quan es desa l'element.
 */
function useItemExpenses(refType: RefType, refId: string, isNew: boolean) {
  const { expenses } = useStore()
  const [pending, setPending] = useState<Expense[]>([])
  const draftRef = useRef<ExpenseDraftHandle>(null)
  const [invalid, setInvalid] = useState(false)
  const items = isNew ? pending : expenses.filter((e) => e.refType === refType && e.refId === refId)
  const make = (e: NewExpense): Expense => ({ ...e, id: newId('expenses'), refType, refId, createdAt: Date.now() })
  return {
    editor: (
      <ExpensesEditor
        items={items}
        onAdd={(e) => (isNew ? setPending((p) => [...p, make(e)]) : saveExpense(make(e)))}
        onDelete={(id) => (isNew ? setPending((p) => p.filter((x) => x.id !== id)) : deleteExpense(id))}
        draftRef={draftRef}
        onInvalidChange={setInvalid}
      />
    ),
    /** L'import del cost escrit no té un format vàlid: no es pot desar. */
    invalid,
    /**
     * Desa els costos pendents i el que hi hagi escrit sense afegir.
     * Cal cridar-la abans de tancar la fitxa: recull les dades a l'instant.
     */
    flush: () => {
      const typed = draftRef.current?.take()
      return Promise.all([...pending, ...(typed ? [make(typed)] : [])].map(saveExpense))
    },
  }
}

function Footer({
  isNew,
  canSave,
  onSave,
  onDelete,
}: {
  isNew: boolean
  canSave: boolean
  onSave(): void
  onDelete(): void
}) {
  return (
    <>
      {!isNew && (
        <button className="btn danger ghost" onClick={onDelete}>
          Eliminar
        </button>
      )}
      <button className="btn primary grow" disabled={!canSave} onClick={onSave}>
        {isNew ? 'Crear' : 'Desar'}
      </button>
    </>
  )
}

// ---------------- Tasca ----------------

export function TaskSheet({ target: ref, onClose }: { target: Extract<DetailRef, { type: 'task' }>; onClose(): void }) {
  const store = useStore()
  const existing = ref.id ? store.tasks.find((t) => t.id === ref.id) : undefined
  const isNew = !existing
  const [draft, setDraft] = useState<Task>(
    () =>
      existing ?? {
        id: newId('tasks'),
        gestioId: ref.gestioId ?? store.gestions[0]?.id ?? '',
        title: '',
        status: ref.status ?? 'todo',
        order: Date.now(),
      },
  )
  const exp = useItemExpenses('task', draft.id, isNew)
  const set = (p: Partial<Task>) => setDraft((d) => ({ ...d, ...p }))
  const canSave = draft.title.trim() !== '' && !!draft.gestioId && !whenError(draft) && !exp.invalid

  async function save() {
    const savingCosts = exp.flush()
    onClose()
    await saveTask({ ...draft, title: draft.title.trim() })
    await savingCosts
  }
  async function remove() {
    if (!confirm(`Vols eliminar la tasca «${draft.title}» i els seus costos?`)) return
    onClose()
    await deleteWithExpenses('tasks', draft.id, store.expenses)
  }

  return (
    <Sheet
      title={isNew ? 'Nova tasca' : 'Tasca'}
      onClose={onClose}
      footer={<Footer isNew={isNew} canSave={canSave} onSave={save} onDelete={remove} />}
    >
      <Field label="Tasca">
        <input autoFocus={isNew} value={draft.title} onChange={(e) => set({ title: e.target.value })} placeholder="Ex.: Pujar documentació" />
      </Field>
      <Field label="Gestió">
        <select value={draft.gestioId} onChange={(e) => set({ gestioId: e.target.value })}>
          {store.gestions.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
              {g.provider ? ` (${g.provider})` : ''}
            </option>
          ))}
        </select>
      </Field>
      <div className="field">
        <span className="field-label">Estat</span>
        <Segmented ariaLabel="Estat" value={draft.status} options={TASK_STATUSES} onChange={(status) => set({ status })} />
      </div>
      <WhenFields
        idPrefix="task"
        label="Data (apareix al calendari)"
        value={{ date: draft.date, start: draft.start, end: draft.end }}
        onChange={(w) => set({ date: w.date, start: w.start, end: w.end })}
      />
      <Field label="Notes">
        <textarea rows={3} value={draft.notes ?? ''} onChange={(e) => set({ notes: e.target.value || undefined })} />
      </Field>
      {exp.editor}
    </Sheet>
  )
}

// ---------------- Compra ----------------

export function PurchaseSheet({ target: ref, onClose }: { target: Extract<DetailRef, { type: 'purchase' }>; onClose(): void }) {
  const store = useStore()
  const existing = ref.id ? store.purchases.find((p) => p.id === ref.id) : undefined
  const isNew = !existing
  const [draft, setDraft] = useState<Purchase>(
    () =>
      existing ?? {
        id: newId('purchases'),
        name: '',
        category: ref.category ?? 'electro',
        bought: false,
        createdAt: Date.now(),
      },
  )
  const exp = useItemExpenses('purchase', draft.id, isNew)
  const set = (p: Partial<Purchase>) => setDraft((d) => ({ ...d, ...p }))
  const canSave =
    draft.name.trim() !== '' && !whenError(draft.delivery ?? {}) && !whenError(draft.assembly ?? {}) && !exp.invalid

  async function save() {
    const savingCosts = exp.flush()
    onClose()
    await savePurchase({
      ...draft,
      name: draft.name.trim(),
      delivery: draft.delivery?.date ? draft.delivery : undefined,
      assembly: draft.assembly?.date ? draft.assembly : undefined,
    })
    await savingCosts
  }
  async function remove() {
    if (!confirm(`Vols eliminar «${draft.name}» i els seus costos?`)) return
    onClose()
    await deleteWithExpenses('purchases', draft.id, store.expenses)
  }

  return (
    <Sheet
      title={isNew ? 'Nova compra' : 'Compra'}
      onClose={onClose}
      footer={<Footer isNew={isNew} canSave={canSave} onSave={save} onDelete={remove} />}
    >
      <Field label="Què">
        <input autoFocus={isNew} value={draft.name} onChange={(e) => set({ name: e.target.value })} placeholder="Ex.: Rentadora" />
      </Field>
      <div className="field">
        <span className="field-label">Tipus</span>
        <Segmented ariaLabel="Tipus" value={draft.category} options={PURCHASE_CATEGORIES} onChange={(category) => set({ category })} />
      </div>
      <Field label="Botiga">
        <input value={draft.store ?? ''} onChange={(e) => set({ store: e.target.value || undefined })} placeholder="Ex.: IKEA" />
      </Field>
      <label className="check-row">
        <input type="checkbox" checked={draft.bought} onChange={(e) => set({ bought: e.target.checked })} />
        Ja està comprat
      </label>
      <WhenFields idPrefix="delivery" label="Entrega" value={draft.delivery ?? {}} onChange={(delivery) => set({ delivery })} />
      <WhenFields idPrefix="assembly" label="Muntatge / instal·lació" value={draft.assembly ?? {}} onChange={(assembly) => set({ assembly })} />
      <Field label="Notes">
        <textarea rows={2} value={draft.notes ?? ''} onChange={(e) => set({ notes: e.target.value || undefined })} />
      </Field>
      {exp.editor}
    </Sheet>
  )
}

// ---------------- Esdeveniment ----------------

export function EventSheet({ target: ref, onClose }: { target: Extract<DetailRef, { type: 'event' }>; onClose(): void }) {
  const store = useStore()
  const existing = ref.id ? store.events.find((e) => e.id === ref.id) : undefined
  const isNew = !existing
  const [draft, setDraft] = useState<MoveEvent>(() => existing ?? { id: newId('events'), title: '', date: ref.date })
  const exp = useItemExpenses('event', draft.id, isNew)
  const set = (p: Partial<MoveEvent>) => setDraft((d) => ({ ...d, ...p }))
  const canSave = draft.title.trim() !== '' && !!draft.date && !whenError(draft) && !exp.invalid

  async function save() {
    const savingCosts = exp.flush()
    onClose()
    await saveEvent({ ...draft, title: draft.title.trim() })
    await savingCosts
  }
  async function remove() {
    if (!confirm(`Vols eliminar «${draft.title}» i els seus costos?`)) return
    onClose()
    await deleteWithExpenses('events', draft.id, store.expenses)
  }

  return (
    <Sheet
      title={isNew ? 'Nou esdeveniment' : 'Esdeveniment'}
      onClose={onClose}
      footer={<Footer isNew={isNew} canSave={canSave} onSave={save} onDelete={remove} />}
    >
      <Field label="Títol">
        <input autoFocus={isNew} value={draft.title} onChange={(e) => set({ title: e.target.value })} placeholder="Ex.: Recollir claus" />
      </Field>
      <WhenFields
        idPrefix="event"
        label="Quan"
        value={{ date: draft.date, start: draft.start, end: draft.end }}
        onChange={(w) => set({ date: w.date, start: w.start, end: w.end })}
      />
      <Field label="Lloc">
        <input value={draft.location ?? ''} onChange={(e) => set({ location: e.target.value || undefined })} />
      </Field>
      <Field label="Notes">
        <textarea rows={2} value={draft.notes ?? ''} onChange={(e) => set({ notes: e.target.value || undefined })} />
      </Field>
      {exp.editor}
    </Sheet>
  )
}

// ---------------- Despesa solta (sense element) ----------------

export function ExpenseSheet({ target: ref, onClose }: { target: Extract<DetailRef, { type: 'expense' }>; onClose(): void }) {
  const store = useStore()
  const existing = ref.id ? store.expenses.find((e) => e.id === ref.id) : undefined
  const [draft, setDraft] = useState<Expense>(
    () =>
      existing ?? { id: newId('expenses'), amount: 0, concept: '', paidBy: 'p1', refType: 'none', createdAt: Date.now() },
  )
  const [amount, setAmount] = useState(existing ? String(existing.amount).replace('.', ',') : '')
  const parsed = parseAmount(amount)
  const canSave = draft.concept.trim() !== '' && parsed.value !== undefined

  async function save() {
    if (parsed.value === undefined) return
    onClose()
    await saveExpense({ ...draft, concept: draft.concept.trim(), amount: parsed.value })
  }
  async function remove() {
    if (!confirm(`Vols eliminar la despesa «${draft.concept}»?`)) return
    onClose()
    await deleteExpense(draft.id)
  }

  return (
    <Sheet
      title={existing ? 'Despesa' : 'Nova despesa'}
      onClose={onClose}
      footer={<Footer isNew={!existing} canSave={canSave} onSave={save} onDelete={remove} />}
    >
      <Field label="Import (€)" error={parsed.error ?? null}>
        <input
          className="amount-input"
          autoFocus={!existing}
          inputMode="decimal"
          aria-invalid={!!parsed.error}
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="0,00"
        />
      </Field>
      <Field label="Concepte">
        <input value={draft.concept} onChange={(e) => setDraft({ ...draft, concept: e.target.value })} placeholder="Ex.: Caixes de cartró" />
      </Field>
      <div className="field">
        <span className="field-label">Qui ha pagat</span>
        <Segmented ariaLabel="Qui ha pagat" value={draft.paidBy} options={payerOptions(store.settings)} onChange={(paidBy) => setDraft({ ...draft, paidBy })} />
      </div>
    </Sheet>
  )
}

export function DetailHost({ detail, onClose }: { detail: DetailRef; onClose(): void }) {
  const key = `${detail.type}:${detail.id ?? 'new'}`
  switch (detail.type) {
    case 'task':
      return <TaskSheet key={key} target={detail} onClose={onClose} />
    case 'purchase':
      return <PurchaseSheet key={key} target={detail} onClose={onClose} />
    case 'event':
      return <EventSheet key={key} target={detail} onClose={onClose} />
    case 'expense':
      return <ExpenseSheet key={key} target={detail} onClose={onClose} />
  }
}
