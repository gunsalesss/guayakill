import { ChevronDown, Settings as Gear } from 'lucide-react'
import { useState } from 'react'
import { payerName } from '../components/fields'
import { Fab, TopBar, useUI } from '../components/ui'
import { euro } from '../lib/format'
import { useStore, type Data } from '../lib/store'
import type { DetailRef, Expense, PayerId } from '../lib/types'

interface Line {
  label: string
  amount: number
  color?: string
}

interface Group {
  id: string
  label: string
  amount: number
  lines: Line[]
}

function describe(e: Expense, d: Data): { item: string; group: string; sub: string; color?: string; open: DetailRef } {
  if (e.refType === 'task') {
    const t = d.tasks.find((x) => x.id === e.refId)
    const g = d.gestions.find((x) => x.id === t?.gestioId)
    return { item: t?.title ?? 'Tasca eliminada', group: 'gestions', sub: g?.name ?? 'Gestió', color: g?.color, open: { type: 'task', id: e.refId } }
  }
  if (e.refType === 'purchase') {
    const p = d.purchases.find((x) => x.id === e.refId)
    return { item: p?.name ?? 'Compra eliminada', group: 'compres', sub: p?.name ?? 'Compra', open: { type: 'purchase', id: e.refId } }
  }
  if (e.refType === 'event') {
    const ev = d.events.find((x) => x.id === e.refId)
    return { item: ev?.title ?? 'Esdeveniment eliminat', group: 'esdeveniments', sub: ev?.title ?? 'Esdeveniment', open: { type: 'event', id: e.refId } }
  }
  return { item: e.concept, group: 'altres', sub: e.concept || 'Altres', open: { type: 'expense', id: e.id } }
}

const GROUP_LABELS: Record<string, string> = {
  gestions: 'Gestions',
  compres: 'Compres',
  esdeveniments: 'Esdeveniments',
  altres: 'Altres despeses',
}

export function FinancesTab() {
  const store = useStore()
  const ui = useUI()
  const [openGroup, setOpenGroup] = useState<string | null>(null)
  const { expenses, settings } = store
  const total = expenses.reduce((s, e) => s + e.amount, 0)

  const byPayer: { id: PayerId; amount: number }[] = (['p1', 'p2', 'conjunt'] as PayerId[]).map((id) => ({
    id,
    amount: expenses.filter((e) => e.paidBy === id).reduce((s, e) => s + e.amount, 0),
  }))

  const groups = new Map<string, Group>()
  for (const e of expenses) {
    const info = describe(e, store)
    const g = groups.get(info.group) ?? { id: info.group, label: GROUP_LABELS[info.group], amount: 0, lines: [] }
    g.amount += e.amount
    const line = g.lines.find((l) => l.label === info.sub)
    if (line) line.amount += e.amount
    else g.lines.push({ label: info.sub, amount: e.amount, color: info.color })
    groups.set(info.group, g)
  }
  const sortedGroups = [...groups.values()].sort((a, b) => b.amount - a.amount)
  sortedGroups.forEach((g) => g.lines.sort((a, b) => b.amount - a.amount))

  return (
    <>
      <TopBar title="Finances">
        <button className="icon-btn" onClick={() => ui.openPanel('settings')} aria-label="Configuració">
          <Gear size={20} />
        </button>
      </TopBar>
      <main className="content fin-layout">
        <div className="fin-top">
        <section className="card total-card">
          <span className="muted small">Total gastat</span>
          <strong className="total" data-testid="total">
            {euro(total)}
          </strong>
          <span className="muted small">{expenses.length} despeses</span>
        </section>

        <div className="fin-payers">
        <div className="section-head">
          <h2>Qui ha pagat</h2>
        </div>
        <section className="card">
          {byPayer.map((p) => (
            <div key={p.id} className="bar-row">
              <div className="bar-label">
                <span>{payerName(settings, p.id)}</span>
                <span className="amount">{euro(p.amount)}</span>
              </div>
              <div className="bar">
                <span className={`bar-fill payer-${p.id}`} style={{ width: total ? `${(p.amount / total) * 100}%` : 0 }} />
              </div>
            </div>
          ))}
        </section>
        </div>
        </div>

        <div className="fin-bottom">
        <div className="fin-breakdown">
        <div className="section-head">
          <h2>Desglossament</h2>
        </div>
        {sortedGroups.length === 0 && (
          <p className="empty">Encara no hi ha cap despesa. Obre una tasca, una compra o un esdeveniment i afegeix-hi un cost.</p>
        )}
        {sortedGroups.length > 0 && (
          <section className="card breakdown">
            {sortedGroups.map((g) => (
              <div key={g.id} className="group">
                <button className="group-head" aria-expanded={openGroup === g.id} onClick={() => setOpenGroup(openGroup === g.id ? null : g.id)}>
                  <span>{g.label}</span>
                  <span className="amount">{euro(g.amount)}</span>
                  <ChevronDown size={16} className={openGroup === g.id ? 'rot' : ''} />
                </button>
                {openGroup === g.id && (
                  <ul className="group-lines">
                    {g.lines.map((l) => (
                      <li key={l.label}>
                        {l.color && <i style={{ background: l.color }} />}
                        <span>{l.label}</span>
                        <span className="amount">{euro(l.amount)}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </section>
        )}
        </div>

        {expenses.length > 0 && (
          <div className="fin-feed">
            <div className="section-head">
              <h2>Totes les despeses</h2>
            </div>
            <ul className="card expense-feed">
              {expenses.map((e) => {
                const info = describe(e, store)
                return (
                  <li key={e.id}>
                    <button onClick={() => ui.open(info.open)}>
                      <span className="entry-main">
                        <span>{e.refType === 'none' ? e.concept : e.concept ? `${info.item} · ${e.concept}` : info.item}</span>
                        <span className="muted small">
                          {GROUP_LABELS[info.group]} · {payerName(settings, e.paidBy)}
                        </span>
                      </span>
                      <span className="amount">{euro(e.amount)}</span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>
        )}
        </div>
      </main>
      <Fab label="Nova despesa" onClick={() => ui.open({ type: 'expense' })} />
    </>
  )
}
