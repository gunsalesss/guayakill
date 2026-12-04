import { GoogleAuthProvider, onAuthStateChanged, signInWithCredential, signInWithPopup, signInWithRedirect, signOut, type User } from 'firebase/auth'
import { CalendarDays, ShoppingCart, SquareKanban, Wallet } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState, type ComponentType } from 'react'
import { DetailHost } from './components/details'
import { GestionsSheet, SettingsSheet, SyncSheet } from './components/panels'
import { Toast, UIContext, type PanelName, type ToastKind, type ToastMsg } from './components/ui'
import { auth, isDemo } from './lib/firebase'
import { StoreProvider, useStore } from './lib/store'
import type { DetailRef } from './lib/types'
import { CalendarTab } from './tabs/CalendarTab'
import { ComprasTab } from './tabs/ComprasTab'
import { FinancesTab } from './tabs/FinancesTab'
import { GestionsTab } from './tabs/GestionsTab'

type TabId = 'calendari' | 'gestions' | 'compres' | 'finances'

const TABS: { id: TabId; label: string; icon: ComponentType<{ size?: number }> }[] = [
  { id: 'calendari', label: 'Calendari', icon: CalendarDays },
  { id: 'gestions', label: 'Gestions', icon: SquareKanban },
  { id: 'compres', label: 'Compres', icon: ShoppingCart },
  { id: 'finances', label: 'Finances', icon: Wallet },
]

const tabFromHash = (): TabId => {
  const h = location.hash.slice(1) as TabId
  return TABS.some((t) => t.id === h) ? h : 'calendari'
}

function Login() {
  const [error, setError] = useState<string | null>(null)
  async function google() {
    setError(null)
    try {
      await signInWithPopup(auth, new GoogleAuthProvider())
    } catch (e) {
      const code = (e as { code?: string }).code
      if (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment')
        return signInWithRedirect(auth, new GoogleAuthProvider())
      if (code !== 'auth/popup-closed-by-user' && code !== 'auth/cancelled-popup-request') setError((e as Error).message)
    }
  }
  // A l'emulador, una credencial de Google "falsa" amb el correu triat és vàlida.
  const demo = (n: 1 | 2) =>
    signInWithCredential(
      auth,
      GoogleAuthProvider.credential(JSON.stringify({ sub: `demo-persona-${n}`, email: `persona${n}@demo.test`, email_verified: true, name: `Persona ${n}` })),
    ).catch((e) => setError(e.message))

  return (
    <div className="login">
      <img src="/icon.svg" alt="" width={88} height={88} />
      <h1>Mudança</h1>
      <p className="muted">Tràmits, compres, dates i despeses, compartits entre tots dos.</p>
      <button className="btn primary block" onClick={google}>
        Entra amb Google
      </button>
      {isDemo && (
        <div className="demo-box">
          <p className="small">
            <strong>Mode demo</strong> (emulador local, sense projecte de Firebase)
          </p>
          <div className="row">
            <button className="btn ghost grow" onClick={() => demo(1)}>
              Entra com a Persona 1
            </button>
            <button className="btn ghost grow" onClick={() => demo(2)}>
              Entra com a Persona 2
            </button>
          </div>
        </div>
      )}
      {error && <p className="error small">{error}</p>}
    </div>
  )
}

function Shell({ user }: { user: User }) {
  const { ready, error } = useStore()
  const [tab, setTab] = useState<TabId>(tabFromHash)
  const [detail, setDetail] = useState<DetailRef | null>(null)
  const [panel, setPanel] = useState<PanelName | null>(null)
  const [toastMsg, setToastMsg] = useState<ToastMsg | null>(null)
  const hideToast = useCallback(() => setToastMsg(null), [])

  useEffect(() => {
    const onHash = () => setTab(tabFromHash())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  const close = useCallback(() => {
    setDetail(null)
    setPanel(null)
  }, [])
  const ui = useMemo(
    () => ({
      open: (r: DetailRef) => {
        setPanel(null)
        setDetail(r)
      },
      openPanel: (p: PanelName) => {
        setDetail(null)
        setPanel(p)
      },
      close,
      toast: (text: string, kind: ToastKind = 'ok') => setToastMsg({ id: Date.now(), text, kind }),
    }),
    [close],
  )

  if (error?.code === 'permission-denied')
    return (
      <div className="login">
        <h1>Sense accés</h1>
        <p className="muted">
          El compte <strong>{user.email}</strong> no és a la llista de persones autoritzades (fitxer{' '}
          <code>firestore.rules</code>).
        </p>
        <button className="btn block" onClick={() => signOut(auth)}>
          Entra amb un altre compte
        </button>
      </div>
    )
  if (error) return <div className="login"><p className="error">Error carregant les dades: {error.message}</p></div>
  if (!ready) return <div className="loading">Carregant…</div>

  return (
    <UIContext.Provider value={ui}>
      <div className="app">
        {tab === 'calendari' && <CalendarTab user={user} />}
        {tab === 'gestions' && <GestionsTab />}
        {tab === 'compres' && <ComprasTab />}
        {tab === 'finances' && <FinancesTab />}
        <nav className="bottom-nav" aria-label="Seccions">
          <div className="nav-brand" aria-hidden>
            <img src="/icon.svg" alt="" width={36} height={36} />
            <span>Guayakill</span>
          </div>
          {TABS.map(({ id, label, icon: Icon }) => (
            <a key={id} href={`#${id}`} className={tab === id ? 'active' : ''} aria-current={tab === id ? 'page' : undefined}>
              <Icon size={22} />
              <span>{label}</span>
            </a>
          ))}
        </nav>
      </div>
      {detail && <DetailHost detail={detail} onClose={close} />}
      {panel === 'settings' && <SettingsSheet user={user} onClose={close} />}
      {panel === 'sync' && <SyncSheet user={user} onClose={close} />}
      {panel === 'gestions' && <GestionsSheet onClose={close} />}
      {toastMsg && <Toast key={toastMsg.id} msg={toastMsg} onDone={hideToast} />}
    </UIContext.Provider>
  )
}

export default function App() {
  const [user, setUser] = useState<User | null | undefined>(undefined)
  useEffect(() => onAuthStateChanged(auth, setUser), [])
  if (user === undefined) return <div className="loading">Carregant…</div>
  if (!user) return <Login />
  return (
    <StoreProvider key={user.uid}>
      <Shell user={user} />
    </StoreProvider>
  )
}
