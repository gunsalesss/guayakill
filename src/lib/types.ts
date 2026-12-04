export type PayerId = 'p1' | 'p2' | 'conjunt'

export interface Settings {
  people: { p1: string; p2: string }
  moveDate: string
}

export interface Gestio {
  id: string
  name: string
  provider?: string
  color: string
  order: number
  notes?: string
}

export type TaskStatus = 'todo' | 'doing' | 'done'

export const TASK_STATUSES: { id: TaskStatus; label: string }[] = [
  { id: 'todo', label: 'Pendent' },
  { id: 'doing', label: 'En curs' },
  { id: 'done', label: 'Fet' },
]

/** Data i franja horària opcionals. Dates 'YYYY-MM-DD', hores 'HH:MM' (hora de Madrid). */
export interface When {
  date?: string
  start?: string
  end?: string
}

export interface Task extends When {
  id: string
  gestioId: string
  title: string
  status: TaskStatus
  order: number
  notes?: string
}

export type PurchaseCategory = 'electro' | 'moble' | 'altres'

export const PURCHASE_CATEGORIES: { id: PurchaseCategory; label: string }[] = [
  { id: 'electro', label: 'Electrodomèstics' },
  { id: 'moble', label: 'Mobles' },
  { id: 'altres', label: 'Altres' },
]

export interface Purchase {
  id: string
  name: string
  category: PurchaseCategory
  store?: string
  bought: boolean
  delivery?: When
  assembly?: When
  notes?: string
  createdAt: number
}

export interface MoveEvent extends When {
  id: string
  title: string
  location?: string
  notes?: string
}

export type RefType = 'task' | 'purchase' | 'event' | 'none'

export interface Expense {
  id: string
  amount: number
  concept: string
  paidBy: PayerId
  refType: RefType
  refId?: string
  createdAt: number
}

export type DetailRef =
  | { type: 'task'; id?: string; gestioId?: string; status?: TaskStatus }
  | { type: 'purchase'; id?: string; category?: PurchaseCategory }
  | { type: 'event'; id?: string; date?: string }
  | { type: 'expense'; id?: string }
