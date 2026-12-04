import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  runTransaction,
  setDoc,
  updateDoc,
  writeBatch,
  type FirestoreError,
} from 'firebase/firestore'
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { db } from './firebase'
import { seedEvents, seedGestions, seedPurchases, seedSettings, seedTasks } from './seed'
import type { Expense, Gestio, MoveEvent, Purchase, RefType, Settings, Task, TaskStatus } from './types'

export interface Data {
  settings: Settings
  gestions: Gestio[]
  tasks: Task[]
  purchases: Purchase[]
  events: MoveEvent[]
  expenses: Expense[]
}

type ColName = 'gestions' | 'tasks' | 'purchases' | 'events' | 'expenses'

interface Store extends Data {
  ready: boolean
  error: FirestoreError | null
}

const StoreContext = createContext<Store | null>(null)

export const newId = (col: ColName) => doc(collection(db, col)).id

function withoutId<T extends { id: string }>(obj: T): Omit<T, 'id'> {
  const { id: _id, ...rest } = obj
  return rest
}

/** Crea les dades inicials una sola vegada, encara que les dues persones entrin alhora. */
async function seedIfEmpty() {
  const settingsRef = doc(db, 'meta', 'settings')
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(settingsRef)
    if (snap.exists()) return
    tx.set(settingsRef, { ...seedSettings, seededAt: Date.now() })
    seedGestions.forEach((g) => tx.set(doc(db, 'gestions', g.id), withoutId(g)))
    seedTasks.forEach((t) => tx.set(doc(db, 'tasks', t.id), withoutId(t)))
    seedPurchases.forEach((p) => tx.set(doc(db, 'purchases', p.id), withoutId(p)))
    seedEvents.forEach((e) => tx.set(doc(db, 'events', e.id), withoutId(e)))
  })
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings | null>(null)
  const [cols, setCols] = useState<Partial<Record<ColName, unknown[]>>>({})
  const [error, setError] = useState<FirestoreError | null>(null)

  useEffect(() => {
    let cancelled = false
    const unsubs: (() => void)[] = []
    seedIfEmpty()
      .catch((e: FirestoreError) => !cancelled && setError(e))
      .finally(() => {
        if (cancelled) return
        unsubs.push(
          onSnapshot(
            doc(db, 'meta', 'settings'),
            (s) => setSettings((s.data() as Settings) ?? seedSettings),
            setError,
          ),
        )
        const names: ColName[] = ['gestions', 'tasks', 'purchases', 'events', 'expenses']
        for (const name of names) {
          unsubs.push(
            onSnapshot(
              collection(db, name),
              (snap) =>
                setCols((c) => ({ ...c, [name]: snap.docs.map((d) => ({ id: d.id, ...d.data() })) })),
              setError,
            ),
          )
        }
      })
    return () => {
      cancelled = true
      unsubs.forEach((u) => u())
    }
  }, [])

  const value = useMemo<Store>(() => {
    const ready = !!settings && Object.keys(cols).length === 5
    return {
      ready,
      error,
      settings: settings ?? seedSettings,
      gestions: ((cols.gestions ?? []) as Gestio[]).slice().sort((a, b) => a.order - b.order),
      tasks: (cols.tasks ?? []) as Task[],
      purchases: ((cols.purchases ?? []) as Purchase[]).slice().sort((a, b) => a.createdAt - b.createdAt),
      events: (cols.events ?? []) as MoveEvent[],
      expenses: ((cols.expenses ?? []) as Expense[]).slice().sort((a, b) => b.createdAt - a.createdAt),
    }
  }, [settings, cols, error])

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useStore() {
  const s = useContext(StoreContext)
  if (!s) throw new Error('useStore fora de StoreProvider')
  return s
}

// ---------- Mutacions ----------

const save = <T extends { id: string }>(col: ColName, obj: T) => setDoc(doc(db, col, obj.id), withoutId(obj))

export const saveGestio = (g: Gestio) => save('gestions', g)
export const saveTask = (t: Task) => save('tasks', t)
export const savePurchase = (p: Purchase) => save('purchases', p)
export const saveEvent = (e: MoveEvent) => save('events', e)
export const saveExpense = (e: Expense) => save('expenses', e)
export const deleteExpense = (id: string) => deleteDoc(doc(db, 'expenses', id))
export const saveSettings = (s: Settings) => setDoc(doc(db, 'meta', 'settings'), s, { merge: true })

export const moveTask = (id: string, status: TaskStatus) => updateDoc(doc(db, 'tasks', id), { status })
export const togglePurchaseBought = (p: Purchase) => updateDoc(doc(db, 'purchases', p.id), { bought: !p.bought })

/** Elimina un element juntament amb les despeses que hi estan associades. */
export async function deleteWithExpenses(
  col: 'tasks' | 'purchases' | 'events',
  id: string,
  expenses: Expense[],
) {
  const refType: RefType = col === 'tasks' ? 'task' : col === 'purchases' ? 'purchase' : 'event'
  const batch = writeBatch(db)
  batch.delete(doc(db, col, id))
  expenses
    .filter((e) => e.refType === refType && e.refId === id)
    .forEach((e) => batch.delete(doc(db, 'expenses', e.id)))
  await batch.commit()
}

/** Elimina una gestió amb totes les seves tasques i les despeses d'aquestes. */
export async function deleteGestio(id: string, tasks: Task[], expenses: Expense[]) {
  const batch = writeBatch(db)
  batch.delete(doc(db, 'gestions', id))
  const taskIds = new Set(tasks.filter((t) => t.gestioId === id).map((t) => t.id))
  taskIds.forEach((tid) => batch.delete(doc(db, 'tasks', tid)))
  expenses
    .filter((e) => e.refType === 'task' && e.refId && taskIds.has(e.refId))
    .forEach((e) => batch.delete(doc(db, 'expenses', e.id)))
  await batch.commit()
}
