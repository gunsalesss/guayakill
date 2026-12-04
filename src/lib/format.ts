const euroFmt = new Intl.NumberFormat('ca-ES', { style: 'currency', currency: 'EUR' })
export const euro = (n: number) => euroFmt.format(n)

/** 'YYYY-MM-DD' → Date a mitjanit local (sense problemes de zona horària). */
export function parseDay(day: string) {
  const [y, m, d] = day.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function toDay(d: Date) {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

export const today = () => toDay(new Date())

export function addDays(day: string, n: number) {
  const d = parseDay(day)
  d.setDate(d.getDate() + n)
  return toDay(d)
}

const longFmt = new Intl.DateTimeFormat('ca-ES', { weekday: 'long', day: 'numeric', month: 'long' })
const shortFmt = new Intl.DateTimeFormat('ca-ES', { day: 'numeric', month: 'short' })
const monthFmt = new Intl.DateTimeFormat('ca-ES', { month: 'long', year: 'numeric' })

export const longDay = (day: string) => longFmt.format(parseDay(day))
export const shortDay = (day: string) => shortFmt.format(parseDay(day))
export const monthTitle = (y: number, m: number) => monthFmt.format(new Date(y, m, 1)).replace(/^de /, '')

export function timeRange(start?: string, end?: string) {
  if (!start) return 'Tot el dia'
  return end ? `${start}–${end}` : start
}

export function daysUntil(day: string) {
  return Math.round((parseDay(day).getTime() - parseDay(today()).getTime()) / 86_400_000)
}

/**
 * Llegeix un import escrit a mà ("12", "12,5", "12.50 €").
 * Buit no és error (encara no s'ha escrit res), però tampoc té valor.
 */
export function parseAmount(text: string): { value?: number; error?: string } {
  const t = text.replace(/[\s€]/g, '')
  if (!t) return {}
  if (!/^(\d+([.,]\d*)?|[.,]\d+)$/.test(t)) return { error: 'Només números, p. ex. 12,50' }
  if ((t.split(/[.,]/)[1] ?? '').length > 2) return { error: 'Com a màxim 2 decimals' }
  const value = Number(t.replace(',', '.'))
  if (!(value > 0)) return { error: 'Ha de ser més gran que 0' }
  return { value: Math.round(value * 100) / 100 }
}

/** Errors d'una franja horària: Google Calendar rebutja els esdeveniments que acaben abans de començar. */
export function whenError(w: { date?: string; start?: string; end?: string }): string | undefined {
  if (!w.date || !w.end) return undefined
  if (!w.start) return 'Falta l’hora d’inici'
  if (w.end <= w.start) return 'L’hora de fi ha de ser posterior a la d’inici'
  return undefined
}
