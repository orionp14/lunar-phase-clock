import { useEffect, useRef, useState } from 'react'
import DateField from './DateField.jsx'

const NOTE = 2500 // ms a result stays on a button

/** A button's words, with a result in their place for a while. The width stays, so nothing beside it moves. */
const Label = ({ text, note }) => (
  <span className="label">
    <span data-hidden={note ? '' : undefined}>{text}</span>
    {note && <span aria-hidden="true">{note}</span>}
  </span>
)

/**
 * The top line: edition, date, and what can be done. The date is also the way to change it:
 * it turns into a field where it stands. `part` hands out refs for text written every frame.
 */
export default function Header({ part, found, live, dayShown, onFind, onCopy, onSave, onReset }) {
  const [open, setOpen] = useState(false)
  const [note, setNote] = useState(null)
  const area = useRef()
  const date = useRef()
  const returning = useRef(false)

  /** Close, and hand the keyboard's place back to the date. */
  const close = () => {
    setOpen(false)
    returning.current = true
  }
  useEffect(() => {
    if (open || !returning.current) return
    returning.current = false
    date.current.focus({ focusVisible: false })
  }, [open])

  // Pressing anywhere else puts the field away.
  useEffect(() => {
    if (!open) return
    const outside = (e) => area.current.contains(e.target) || setOpen(false)
    document.addEventListener('pointerdown', outside)
    document.addEventListener('focusin', outside)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('focusin', outside)
    }
  }, [open])

  useEffect(() => {
    if (!note) return
    const timer = setTimeout(() => setNote(null), NOTE)
    return () => clearTimeout(timer)
  }, [note])

  return (
    <header className="bar">
      <p className="edition" ref={part('edition')} />
      <div className="date" ref={area}>
        <button type="button" ref={date} hidden={open} onClick={() => setOpen(true)}>
          <span className="unseen">Change date, </span>
          <span ref={part('date')} />
        </button>
        {open && <DateField start={found && dayShown()} onFind={onFind} onClose={close} />}
      </div>
      <div className="actions">
        {found ? (
          <>
            <button type="button" onClick={async () => setNote({ save: await onSave() })}><Label text="Save poster" note={note?.save} /></button>
            <button type="button" onClick={async () => setNote({ copy: await onCopy() })}><Label text="Copy link" note={note?.copy} /></button>
          </>
        ) : (
          <button type="button" onClick={() => setOpen(true)}>Find your moon</button>
        )}
        {!live && <button type="button" onClick={onReset}>Today</button>}
        <span className="unseen" role="status">{note?.copy ?? note?.save}</span>
      </div>
    </header>
  )
}
