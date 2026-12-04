import { googleClientId } from './firebase'
import type { CalendarApi, GEvent, GEventBody } from './calendarSync'

/** Permís mínim: crear calendaris propis i gestionar-ne els esdeveniments (no veu els altres calendaris). */
export const CALENDAR_SCOPE = 'https://www.googleapis.com/auth/calendar.app.created'
const API = 'https://www.googleapis.com/calendar/v3'

interface TokenResponse {
  access_token?: string
  expires_in?: number
  error?: string
  error_description?: string
}

interface TokenClient {
  requestAccessToken(opts?: { prompt?: string; login_hint?: string }): void
}

declare global {
  interface Window {
    google?: {
      accounts: {
        oauth2: {
          initTokenClient(cfg: {
            client_id: string
            scope: string
            callback: (r: TokenResponse) => void
            error_callback?: (e: { type: string; message?: string }) => void
          }): TokenClient
        }
      }
    }
  }
}

let gisPromise: Promise<void> | null = null
function loadGis() {
  gisPromise ??= new Promise<void>((resolve, reject) => {
    const s = document.createElement('script')
    s.src = 'https://accounts.google.com/gsi/client'
    s.async = true
    s.onload = () => resolve()
    s.onerror = () => {
      gisPromise = null
      reject(new Error('No s’ha pogut carregar Google Identity Services. Tens connexió?'))
    }
    document.head.appendChild(s)
  })
  return gisPromise
}

let cached: { token: string; expiresAt: number } | null = null

/** Obre la finestra de Google (si cal) i retorna un token d'accés per a Calendar. */
export async function getAccessToken(loginHint?: string): Promise<string> {
  if (!googleClientId) throw new Error('Falta configurar VITE_GOOGLE_CLIENT_ID (mira GOOGLE_CALENDAR.md).')
  if (cached && cached.expiresAt > Date.now() + 60_000) return cached.token
  await loadGis()
  return new Promise((resolve, reject) => {
    const client = window.google!.accounts.oauth2.initTokenClient({
      client_id: googleClientId!,
      scope: CALENDAR_SCOPE,
      callback: (r) => {
        if (!r.access_token) return reject(new Error(r.error_description || r.error || 'Permís denegat'))
        cached = { token: r.access_token, expiresAt: Date.now() + (r.expires_in ?? 3600) * 1000 }
        resolve(r.access_token)
      },
      error_callback: (e) =>
        reject(new Error(e.type === 'popup_closed' ? 'Has tancat la finestra de Google.' : e.message || e.type)),
    })
    client.requestAccessToken({ prompt: '', login_hint: loginHint })
  })
}

export function createGoogleCalendarApi(token: string): CalendarApi {
  async function call<T>(path: string, init: RequestInit = {}): Promise<T> {
    const res = await fetch(API + path, {
      ...init,
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', ...init.headers },
    })
    if (res.status === 401) cached = null
    if (!res.ok) {
      const body = await res.json().catch(() => ({}))
      const err = new Error(body?.error?.message || `Error ${res.status} de Google Calendar`) as Error & {
        status?: number
      }
      err.status = res.status
      throw err
    }
    return res.status === 204 ? (undefined as T) : res.json()
  }
  const cal = (id: string) => `/calendars/${encodeURIComponent(id)}`

  return {
    async calendarExists(id) {
      try {
        await call(cal(id))
        return true
      } catch (e) {
        if ((e as { status?: number }).status === 404 || (e as { status?: number }).status === 403) return false
        throw e
      }
    },
    async createCalendar(summary, timeZone) {
      const c = await call<{ id: string }>('/calendars', { method: 'POST', body: JSON.stringify({ summary, timeZone }) })
      return c.id
    },
    async listEvents(id) {
      const out: GEvent[] = []
      let pageToken: string | undefined
      do {
        const q = new URLSearchParams({ maxResults: '2500', showDeleted: 'false' })
        if (pageToken) q.set('pageToken', pageToken)
        const r = await call<{ items: GEvent[]; nextPageToken?: string }>(`${cal(id)}/events?${q}`)
        out.push(...(r.items ?? []))
        pageToken = r.nextPageToken
      } while (pageToken)
      return out
    },
    async insertEvent(id, body: GEventBody) {
      await call(`${cal(id)}/events`, { method: 'POST', body: JSON.stringify(body) })
    },
    async updateEvent(id, eventId, body: GEventBody) {
      await call(`${cal(id)}/events/${encodeURIComponent(eventId)}`, { method: 'PUT', body: JSON.stringify(body) })
    },
    async deleteEvent(id, eventId) {
      await call(`${cal(id)}/events/${encodeURIComponent(eventId)}`, { method: 'DELETE' })
    },
  }
}
