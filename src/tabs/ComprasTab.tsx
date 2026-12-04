import { Check, Settings as Gear, Truck, Wrench } from 'lucide-react'
import { useState } from 'react'
import { Fab, Segmented, TopBar, useUI } from '../components/ui'
import { euro, shortDay } from '../lib/format'
import { togglePurchaseBought, useStore } from '../lib/store'
import { PURCHASE_CATEGORIES, type Purchase, type PurchaseCategory } from '../lib/types'

type Filter = 'all' | PurchaseCategory

function PurchaseRow({ p, cost }: { p: Purchase; cost: number }) {
  const ui = useUI()
  return (
    <li className={`purchase ${p.bought ? 'bought' : ''}`}>
      <button
        className="check"
        role="checkbox"
        aria-checked={p.bought}
        aria-label={`${p.name}: ${p.bought ? 'comprat' : 'per comprar'}`}
        onClick={() => togglePurchaseBought(p)}
      >
        {p.bought && <Check size={16} />}
      </button>
      <button className="purchase-main" onClick={() => ui.open({ type: 'purchase', id: p.id })}>
        <span className="purchase-name">
          {p.name}
          {p.store && <span className="muted"> · {p.store}</span>}
        </span>
        <span className="purchase-meta">
          {p.delivery?.date && (
            <span className="pill delivery">
              <Truck size={12} /> {shortDay(p.delivery.date)}
              {p.delivery.start ? ` ${p.delivery.start}` : ''}
            </span>
          )}
          {p.assembly?.date && (
            <span className="pill assembly">
              <Wrench size={12} /> {shortDay(p.assembly.date)}
              {p.assembly.start ? ` ${p.assembly.start}` : ''}
            </span>
          )}
        </span>
      </button>
      {cost > 0 && <span className="amount">{euro(cost)}</span>}
    </li>
  )
}

export function ComprasTab() {
  const { purchases, expenses } = useStore()
  const ui = useUI()
  const [filter, setFilter] = useState<Filter>('all')
  const costBy = new Map<string, number>()
  for (const e of expenses) if (e.refType === 'purchase' && e.refId) costBy.set(e.refId, (costBy.get(e.refId) ?? 0) + e.amount)

  const list = purchases.filter((p) => filter === 'all' || p.category === filter)
  const toBuy = list.filter((p) => !p.bought)
  const bought = list.filter((p) => p.bought)

  const render = (items: Purchase[]) => (
    <ul className="purchases">
      {items.map((p) => (
        <PurchaseRow key={p.id} p={p} cost={costBy.get(p.id) ?? 0} />
      ))}
    </ul>
  )

  return (
    <>
      <TopBar title="Compres">
        <button className="icon-btn" onClick={() => ui.openPanel('settings')} aria-label="Configuració">
          <Gear size={20} />
        </button>
      </TopBar>
      <main className="content">
        <Segmented<Filter>
          ariaLabel="Filtrar compres"
          value={filter}
          onChange={setFilter}
          options={[{ id: 'all', label: 'Tot' }, ...PURCHASE_CATEGORIES]}
        />
        <div className="two-col">
        <section>
        <div className="section-head">
          <h2>Per comprar</h2>
          <span className="muted small">{toBuy.length}</span>
        </div>
        {toBuy.length ? render(toBuy) : <p className="empty">Res pendent de comprar.</p>}
        </section>
        <section>
        <div className="section-head">
          <h2>Comprat</h2>
          <span className="muted small">{bought.length}</span>
        </div>
        {bought.length ? render(bought) : <p className="empty">Encara no has marcat res com a comprat.</p>}
        </section>
        </div>
        <p className="hint muted small">Les dates d’entrega i de muntatge surten al calendari.</p>
      </main>
      <Fab
        label="Nova compra"
        // Des d'una pestanya de categoria, la compra nova ja surt amb aquesta categoria.
        onClick={() => ui.open({ type: 'purchase', category: filter === 'all' ? undefined : filter })}
      />
    </>
  )
}
