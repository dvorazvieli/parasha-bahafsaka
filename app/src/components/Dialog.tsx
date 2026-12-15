// A modal for short actions (the style choice in the skill). Native <dialog>: focus, Esc and backdrop for free.
import { friendlyErrorText } from '../lib/error-logging/friendly-error'
import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react'

type Props = {
  title: string
  okText: string
  danger?: boolean
  /** Only one button (e.g. a preview that is just closed). */
  noCancel?: boolean
  onClose: () => void
  /** Return an error message to keep the dialog open, false to keep it open without one
   *  (the messages are next to the fields), or nothing to close it. */
  onSubmit: (form: HTMLFormElement) => Promise<string | false | void> | string | false | void
  children?: ReactNode
}

export function Dialog({ title, okText, danger, noCancel, onClose, onSubmit, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    const d = ref.current!
    d.showModal()
    const first = d.querySelector<HTMLElement>('input:not([type=radio]):not([type=checkbox]),select,textarea') ?? d.querySelector('button')
    first?.focus()
    return () => d.close()
  }, [])

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setBusy(true)
    try {
      setError('')
      const err = await onSubmit(e.currentTarget)
      if (err === false) return
      if (err) setError(err)
      else onClose()
    } catch (x) {
      setError(friendlyErrorText(x, { source: 'dialog', action: 'save', context: { dialog: title } }))
    } finally {
      setBusy(false)
    }
  }

  return (
    <dialog ref={ref} className="s-dlg" aria-labelledby={titleId} onCancel={(e) => { e.preventDefault(); onClose() }}>
      <form noValidate onSubmit={submit}>
        <h2 id={titleId}>{title}</h2>
        {children}
        <p className="err" role="alert">{error}</p>
        <div className="foot-btns">
          <button className={`s-btn ${danger ? 'danger' : 'primary'}`} type="submit" disabled={busy}>{busy ? 'שומרת…' : okText}</button>
          {!noCancel && <button className="s-btn" type="button" onClick={onClose}>ביטול</button>}
        </div>
      </form>
    </dialog>
  )
}
