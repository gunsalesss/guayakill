import { Trash2 } from 'lucide-react'
import { useEffect, useImperativeHandle, useState, type Ref } from 'react'
import { euro, parseAmount, whenError } from '../lib/format'
import { useStore } from '../lib/store'
import type { Expense, PayerId, Settings, When } from '../lib/types'
import { FieldError } from './ui'

export function payerName(settings: Settings, id: PayerId) {
  return id === 'conjunt' ? 'Compte conjunt' : settings.people[id]
}

export function payerOptions(settings: Settings): { id: PayerId; label: string }[] {
  return [
    { id: 'p1', label: settings.people.p1 },
    { id: 'p2', label: settings.people.p2 },
    { id: 'conjunt', label: 'Compte conjunt' },
  ]
}

/** Data + franja horària opcional. */
export function WhenFields({
  value,
  onChange,
  label,
  idPrefix,
}: {
  value: When
  onChange(w: When): void
  label: string
  idPrefix: string
}) {
  const set = (patch: Partial<When>) => onChange({ ...value, ...patch })
  const error = whenError(value)
  const errorId = `${idPrefix}-time-error`
  return (
    <fieldset className="when">
      <legend>{label}</legend>
      <div className="when-row">
        <input
          id={`${idPrefix}-date`}
          aria-label={`${label}: data`}
          type="date"
          value={value.date ?? ''}
          onChange={(e) => set(e.target.value ? { date: e.target.value } : { date: undefined, start: undefined, end: undefined })}
        />
        {value.date && (
          <button type="button" className="link-btn" onClick={() => onChange({})}>
            Treure
          </button>
        )}
      </div>
      {value.date && (
        <div className="when-row">
          <input
            aria-label={`${label}: hora d'inici`}
            type="time"
            value={value.start ?? ''}
            onChange={(e) => set({ start: e.target.value || undefined })}
          />
          <span className="muted">a</span>
          <input
            aria-label={`${label}: hora de fi`}
            type="time"
            aria-invalid={!!error}
            aria-describedby={errorId}
            value={value.end ?? ''}
            onChange={(e) => set({ end: e.target.value || undefined })}
          />
          {!value.start && !value.end && <span className="muted small">Sense hora = tot el dia</span>}
        </div>
      )}
      {value.date && <FieldError id={errorId}>{error}</FieldError>}
    </fieldset>
  )
}

/**
 * Costos d'un element: qui ha pagat què. El pare decideix si es desen
 * directament (element existent) o quan es desi l'element nou.
 */
export type NewExpense = Omit<Expense, 'id' | 'refType' | 'refId' | 'createdAt'>

/** Permet al formulari pare recollir un cost escrit però no afegit. */
export interface ExpenseDraftHandle {
  take(): NewExpense | null
}

export function ExpensesEditor({
  items,
  onAdd,
  onDelete,
  draftRef,
  onInvalidChange,
}: {
  items: Expense[]
  onAdd(e: NewExpense): void
  onDelete(id: string): void
  draftRef?: Ref<ExpenseDraftHandle>
  /** Avisa el pare quan l'import escrit no és vàlid, per no deixar desar i perdre'l. */
  onInvalidChange?(invalid: boolean): void
}) {
  const { settings } = useStore()
  const [concept, setConcept] = useState('')
  const [amount, setAmount] = useState('')
  const [paidBy, setPaidBy] = useState<PayerId>('p1')
  const total = items.reduce((s, e) => s + e.amount, 0)
  const parsed = parseAmount(amount)
  const valid = parsed.value !== undefined
  const invalid = parsed.error !== undefined

  useEffect(() => onInvalidChange?.(invalid), [invalid, onInvalidChange])

  const draft = (): NewExpense | null =>
    parsed.value !== undefined ? { amount: parsed.value, concept: concept.trim(), paidBy } : null

  // En desar l'element, el cost que hi hagi escrit es guarda encara que no s'hagi premut «Afegir».
  useImperativeHandle(draftRef, () => ({
    take() {
      const d = draft()
      if (d) {
        setConcept('')
        setAmount('')
      }
      return d
    },
  }))

  function add() {
    const d = draft()
    if (!d) return
    onAdd(d)
    setConcept('')
    setAmount('')
  }

  return (
    <section className="expenses">
      <div className="expenses-head">
        <h3>Costos</h3>
        <strong>{euro(total)}</strong>
      </div>
      {items.length > 0 && (
        <ul className="expense-list">
          {items.map((e) => (
            <li key={e.id}>
              <div>
                <div>{e.concept || 'Cost'}</div>
                <div className="muted small">Pagat per {payerName(settings, e.paidBy)}</div>
              </div>
              <span className="amount">{euro(e.amount)}</span>
              <button className="icon-btn" onClick={() => onDelete(e.id)} aria-label={`Eliminar cost ${e.concept}`}>
                <Trash2 size={16} />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="expense-form">
        <div className="expense-form-row">
          <input
            className="amount-input"
            inputMode="decimal"
            placeholder="0,00 €"
            aria-label="Import del cost"
            aria-invalid={invalid}
            aria-describedby="expense-amount-error"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && add()}
          />
          <select aria-label="Qui ha pagat" value={paidBy} onChange={(e) => setPaidBy(e.target.value as PayerId)}>
            {payerOptions(settings).map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
        <FieldError id="expense-amount-error">{parsed.error}</FieldError>
        <div className="expense-form-row">
          <input
            placeholder="Concepte (opcional)"
            aria-label="Concepte del cost"
            value={concept}
            onChange={(e) => setConcept(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && add()}
          />
          <button type="button" className="btn small" disabled={!valid} onClick={add}>
            Afegir
          </button>
        </div>
      </div>
    </section>
  )
}
