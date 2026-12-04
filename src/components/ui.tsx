import { AlertCircle, AlertTriangle, Check, X } from 'lucide-react'
import { createContext, useContext, useEffect, type ReactNode } from 'react'
import type { DetailRef } from '../lib/types'

export type PanelName = 'settings' | 'sync' | 'gestions'

export type ToastKind = 'ok' | 'error'
export interface ToastMsg {
  id: number
  text: string
  kind: ToastKind
}

interface UI {
  open(ref: DetailRef): void
  openPanel(p: PanelName): void
  close(): void
  toast(text: string, kind?: ToastKind): void
}

export const UIContext = createContext<UI | null>(null)
export const useUI = () => useContext(UIContext)!

/** Avís flotant sobre la barra de navegació que desapareix sol. */
export function Toast({ msg, onDone }: { msg: ToastMsg; onDone(): void }) {
  useEffect(() => {
    const t = setTimeout(onDone, msg.kind === 'error' ? 6000 : 4000)
    return () => clearTimeout(t)
  }, [msg, onDone])
  return (
    <div className={`toast ${msg.kind}`} role={msg.kind === 'error' ? 'alert' : 'status'} onClick={onDone}>
      {msg.kind === 'ok' ? <Check size={18} /> : <AlertTriangle size={18} />}
      <span>{msg.text}</span>
    </div>
  )
}

export function Sheet({
  title,
  onClose,
  children,
  footer,
}: {
  title: string
  onClose(): void
  children: ReactNode
  footer?: ReactNode
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    document.body.classList.add('no-scroll')
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.classList.remove('no-scroll')
    }
  }, [onClose])

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <div className="sheet-head">
          <span className="sheet-grip" />
          <h2>{title}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Tancar">
            <X size={20} />
          </button>
        </div>
        <div className="sheet-body">{children}</div>
        {footer && <div className="sheet-foot">{footer}</div>}
      </div>
    </div>
  )
}

export function Field({ label, error, children }: { label: string; error?: ReactNode; children: ReactNode }) {
  return (
    <label className="field">
      <span className="field-label">{label}</span>
      {children}
      {error !== undefined && <FieldError>{error}</FieldError>}
    </label>
  )
}

/**
 * Missatge petit sota un camp quan el que s'hi ha escrit no té el format que toca.
 * Queda sempre al DOM (buit si no hi ha error) perquè els lectors de pantalla l'anunciïn.
 */
export function FieldError({ id, children }: { id?: string; children?: ReactNode }) {
  return (
    <span id={id} className="field-error" aria-live="polite">
      {children && (
        <>
          <AlertCircle size={13} aria-hidden />
          {children}
        </>
      )}
    </span>
  )
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  ariaLabel,
}: {
  value: T
  options: { id: T; label: string }[]
  onChange(v: T): void
  ariaLabel: string
}) {
  return (
    <div className="segmented" role="radiogroup" aria-label={ariaLabel}>
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          role="radio"
          aria-checked={value === o.id}
          className={value === o.id ? 'active' : ''}
          onClick={() => onChange(o.id)}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function Fab({ onClick, label }: { onClick(): void; label: string }) {
  return (
    <button className="fab" onClick={onClick} aria-label={label}>
      <span aria-hidden className="fab-plus">+</span>
      <span aria-hidden className="fab-label">{label}</span>
    </button>
  )
}

export function TopBar({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <header className="topbar">
      <h1>{title}</h1>
      <div className="topbar-actions">{children}</div>
    </header>
  )
}
