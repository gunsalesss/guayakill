import { signOut, type User } from 'firebase/auth'
import { doc, onSnapshot, setDoc } from 'firebase/firestore'
import { CalendarCheck, Download, Plus, Trash2 } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { buildEntries } from '../lib/calendarEntries'
import { entriesHash, syncCalendar, type SyncResult } from '../lib/calendarSync'
import { auth, db, googleClientId, isDemo } from '../lib/firebase'
import { createGoogleCalendarApi, getAccessToken } from '../lib/googleCalendar'
import { downloadIcs } from '../lib/ics'
import { ALTRES_GESTIO } from '../lib/seed'
import { deleteGestio, newId, saveGestio, saveSettings, useStore } from '../lib/store'
import type { Gestio } from '../lib/types'
import { Field, Sheet, useUI } from './ui'

// ---------------- Configuració ----------------

export function SettingsSheet({ user, onClose }: { user: User; onClose(): void }) {
  const { settings } = useStore()
  const [p1, setP1] = useState(settings.people.p1)
  const [p2, setP2] = useState(settings.people.p2)
  const [moveDate, setMoveDate] = useState(settings.moveDate)

  async function save() {
    onClose()
    await saveSettings({ people: { p1: p1.trim() || 'Persona 1', p2: p2.trim() || 'Persona 2' }, moveDate })
  }

  return (
    <Sheet
      title="Configuració"
      onClose={onClose}
      footer={
        <button className="btn primary grow" onClick={save}>
          Desar
        </button>
      }
    >
      <p className="muted small">Els noms surten a «Qui ha pagat» i al desglossament de Finances.</p>
      <Field label="Persona 1">
        <input value={p1} onChange={(e) => setP1(e.target.value)} />
      </Field>
      <Field label="Persona 2">
        <input value={p2} onChange={(e) => setP2(e.target.value)} />
      </Field>
      <Field label="Dia de la mudança">
        <input type="date" value={moveDate} onChange={(e) => setMoveDate(e.target.value)} />
      </Field>
      <div className="account-box">
        <div>
          <div className="small muted">Has entrat com a</div>
          <div>{user.email}</div>
          {isDemo && <div className="small warn">Mode demo: dades a l’emulador local</div>}
        </div>
        <button className="btn ghost" onClick={() => signOut(auth)}>
          Sortir
        </button>
      </div>
    </Sheet>
  )
}

// ---------------- Gestions (llista editable) ----------------

const COLORS = ['#e9a23b', '#3b8fd1', '#8a63d2', '#d1553b', '#2f9e6e', '#db2777', '#0d9488', '#64748b']

function GestioRow({ g }: { g: Gestio }) {
  const { tasks, expenses } = useStore()
  const [name, setName] = useState(g.name)
  const [provider, setProvider] = useState(g.provider ?? '')
  const count = tasks.filter((t) => t.gestioId === g.id).length
  const commit = () => {
    if (name.trim() && (name !== g.name || provider !== (g.provider ?? '')))
      saveGestio({ ...g, name: name.trim(), provider: provider.trim() || undefined })
  }
  return (
    <li className="gestio-row">
      <button
        className="color-dot"
        style={{ background: g.color }}
        aria-label={`Canviar color de ${g.name}`}
        onClick={() => saveGestio({ ...g, color: COLORS[(COLORS.indexOf(g.color) + 1) % COLORS.length] })}
      />
      <div className="gestio-inputs">
        <input aria-label="Nom de la gestió" value={name} onChange={(e) => setName(e.target.value)} onBlur={commit} />
        <input aria-label="Proveïdor" placeholder="Proveïdor" value={provider} onChange={(e) => setProvider(e.target.value)} onBlur={commit} />
      </div>
      <button
        className="icon-btn"
        aria-label={`Eliminar gestió ${g.name}`}
        onClick={() => {
          if (confirm(`Vols eliminar «${g.name}» amb les seves ${count} tasques i els seus costos?`))
            deleteGestio(g.id, tasks, expenses)
        }}
      >
        <Trash2 size={18} />
      </button>
    </li>
  )
}

export function GestionsSheet({ onClose }: { onClose(): void }) {
  const { gestions } = useStore()
  const [name, setName] = useState('')
  function add() {
    if (!name.trim()) return
    saveGestio({
      id: newId('gestions'),
      name: name.trim(),
      color: COLORS[gestions.length % COLORS.length],
      // «Altres» es queda sempre l'última.
      order: Math.max(0, ...gestions.filter((g) => g.id !== ALTRES_GESTIO.id).map((g) => g.order)) + 1,
    })
    setName('')
  }
  return (
    <Sheet title="Gestions" onClose={onClose}>
      <ul className="gestio-list">
        {gestions.map((g) => (
          <GestioRow key={g.id} g={g} />
        ))}
      </ul>
      <div className="inline-add">
        <input
          placeholder="Nova gestió (p. ex. Gas)"
          aria-label="Nova gestió"
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && add()}
        />
        <button className="btn" onClick={add} disabled={!name.trim()}>
          <Plus size={16} /> Afegir
        </button>
      </div>
    </Sheet>
  )
}

// ---------------- Sincronització amb Google Calendar ----------------

interface SyncState {
  calendarId?: string
  lastHash?: string
  lastSyncAt?: number
}

export function useSyncState(uid: string) {
  const [state, setState] = useState<SyncState>({})
  useEffect(() => onSnapshot(doc(db, 'syncState', uid), (s) => setState((s.data() as SyncState) ?? {}), () => {}), [uid])
  return state
}

export function useCalendarEntries() {
  const { gestions, tasks, purchases, events } = useStore()
  return useMemo(() => buildEntries({ gestions, tasks, purchases, events }), [gestions, tasks, purchases, events])
}

function syncSummary(r: SyncResult) {
  const parts = [
    r.created && `${r.created} ${r.created === 1 ? 'creat' : 'creats'}`,
    r.updated && `${r.updated} ${r.updated === 1 ? 'actualitzat' : 'actualitzats'}`,
    r.deleted && `${r.deleted} ${r.deleted === 1 ? 'eliminat' : 'eliminats'}`,
  ].filter(Boolean)
  return parts.length
    ? `Google Calendar sincronitzat: ${parts.join(', ')}.`
    : 'Google Calendar ja estava al dia.'
}

export function SyncSheet({ user, onClose }: { user: User; onClose(): void }) {
  const ui = useUI()
  const entries = useCalendarEntries()
  const state = useSyncState(user.uid)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const pending = state.lastHash !== entriesHash(entries)

  async function sync() {
    setBusy(true)
    setError(null)
    try {
      const token = await getAccessToken(user.email ?? undefined)
      const r = await syncCalendar(createGoogleCalendarApi(token), entries, state.calendarId)
      await setDoc(doc(db, 'syncState', user.uid), {
        calendarId: r.calendarId,
        lastHash: entriesHash(entries),
        lastSyncAt: Date.now(),
      })
      ui.toast(syncSummary(r))
      onClose()
    } catch (e) {
      // L'error es mostra dins del panell, que queda obert.
      setError(`No s’ha pogut sincronitzar: ${(e as Error).message}`)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Sheet title="Google Calendar" onClose={onClose}>
      <p>
        Afegeix els <strong>{entries.length} esdeveniments</strong> de la mudança (tasques amb data, entregues i
        muntatges de compres i esdeveniments) a un calendari «Mudança» del teu compte de Google. Si en canvies o
        n’elimines algun, torna a sincronitzar i Google s’actualitzarà.
      </p>
      {googleClientId ? (
        <>
          <div className="sync-status">
            <CalendarCheck size={18} />
            {state.lastSyncAt
              ? `Última sincronització: ${new Date(state.lastSyncAt).toLocaleString('ca-ES')}`
              : 'Encara no s’ha sincronitzat'}
            {state.lastSyncAt && pending && <span className="badge">Hi ha canvis</span>}
          </div>
          <button className="btn primary block" onClick={sync} disabled={busy}>
            {busy ? 'Sincronitzant…' : 'Sincronitzar ara'}
          </button>
          {error && <p className="error small">{error}</p>}
          <p className="muted small">
            Cada persona sincronitza el seu propi Google. L’app només pot veure i modificar el calendari que crea ella
            mateixa.
          </p>
        </>
      ) : (
        <div className="notice">
          <strong>Falta configurar la connexió amb Google.</strong> Cal crear un client OAuth a Google Cloud i posar-ne
          l’ID a <code>VITE_GOOGLE_CLIENT_ID</code> (fitxer <code>.env.local</code>). Els passos són a{' '}
          <code>GOOGLE_CALENDAR.md</code>.
        </div>
      )}
      <button className="btn ghost block" onClick={() => downloadIcs(entries)}>
        <Download size={16} /> Descarregar .ics (importació manual)
      </button>
    </Sheet>
  )
}
