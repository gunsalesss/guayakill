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
