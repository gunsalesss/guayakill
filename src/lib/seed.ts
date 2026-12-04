import type { Gestio, MoveEvent, Purchase, Settings, Task } from './types'

/** Gestió per a les tasques que no encaixen enlloc més; sempre va l'última. */
export const ALTRES_GESTIO: Gestio = { id: 'altres', name: 'Altres', color: '#64748b', order: 99 }

/** Dades inicials de la mudança (desembre de 2026). */
export const seedSettings: Settings = {
  people: { p1: 'Persona 1', p2: 'Persona 2' },
  moveDate: '2026-12-22',
}

export const seedGestions: Gestio[] = [
  { id: 'llum', name: 'Llum', provider: 'Endesa', color: '#e9a23b', order: 1 },
  { id: 'aigua', name: 'Aigua', provider: 'Veolia', color: '#3b8fd1', order: 2 },
  { id: 'internet', name: 'Internet i telèfon', color: '#8a63d2', order: 3 },
  { id: 'mudanca', name: 'Mudança', color: '#d1553b', order: 4 },
  { id: 'padro', name: 'Padró', provider: 'Ajuntament', color: '#2f9e6e', order: 5 },
  ALTRES_GESTIO,
]

export const seedTasks: Task[] = [
  { id: 'llum-nom', gestioId: 'llum', title: 'Canvi de nom', status: 'done', order: 1 },
  { id: 'llum-docs', gestioId: 'llum', title: 'Confirmar la documentació', status: 'todo', order: 2 },
  {
    id: 'aigua-nom',
    gestioId: 'aigua',
    title: 'Canvi de nom',
    status: 'doing',
    order: 1,
    notes: 'Demanat. Falta enviar la documentació.',
  },
  {
    id: 'aigua-docs',
    gestioId: 'aigua',
    title: 'Pujar la documentació (padró / escriptura)',
    status: 'todo',
    order: 2,
  },
  {
    id: 'internet-domicili',
    gestioId: 'internet',
    title: 'Canvi de domicili',
    status: 'doing',
    order: 1,
    notes: 'Demanat.',
  },
  {
    id: 'internet-fibra',
    gestioId: 'internet',
    title: 'Instal·lació de la fibra',
    status: 'todo',
    order: 2,
    date: '2026-12-23',
    start: '09:00',
    end: '14:00',
    notes: "L'instal·lador ve al matí.",
  },
  {
    id: 'mudanca-pressupost',
    gestioId: 'mudanca',
    title: 'Pressupost de la mudança',
    status: 'done',
    order: 1,
    notes: 'Pressupost acceptat.',
  },
  {
    id: 'mudanca-permis-guayaquil',
    gestioId: 'mudanca',
    title: 'Permís ocupació via pública · c/ Guayaquil',
    status: 'doing',
    order: 2,
    date: '2026-12-22',
    start: '08:00',
    end: '14:00',
    notes: 'Permís demanat (8–14 h).',
  },
  {
    id: 'mudanca-permis-cami-roma',
    gestioId: 'mudanca',
    title: 'Permís ocupació via pública · Camí Roma',
    status: 'doing',
    order: 3,
    date: '2026-12-22',
    start: '12:00',
    end: '20:00',
    notes: 'Permís demanat (12–20 h).',
  },
  { id: 'padro-canvi', gestioId: 'padro', title: 'Canvi de padró', status: 'todo', order: 1 },
]

export const seedPurchases: Purchase[] = [
  {
    id: 'armari-ikea',
    name: 'Armari',
    category: 'moble',
    store: 'IKEA',
    bought: true,
    delivery: { date: '2026-12-10' },
    assembly: { date: '2026-12-14' },
    createdAt: Date.UTC(2026, 11, 1),
  },
]

export const seedEvents: MoveEvent[] = [
  { id: 'dia-mudanca', title: 'Dia de la mudança', date: '2026-12-22' },
]
