import { useEffect, useRef, useState } from 'react'
import { FIRST_DATE, LAST_DATE, noonOf } from '../utils/dates.js'

const NOTE = 2500 // ms a result stays on a button

/** `Find your moon`, and for a found moon, its poster and link. */
export default function FindMoon({ found, onFind, onCopy, onSave }) {
  const [open, setOpen] = useState(false)
  const [note, setNote] = useState(null)
  const opener = useRef()
  const field = useRef()
  const wasOpen = useRef(false)

  useEffect(() => {
    if (open) field.current.focus()
    else if (wasOpen.current) opener.current.focus({ focusVisible: false })
    wasOpen.current = open
  }, [open])

  useEffect(() => {
    if (!note) return
    const timer = setTimeout(() => setNote(null), NOTE)
    return () => clearTimeout(timer)
  }, [note])

  if (open) {
    return (
      <form
        className="find"
        onSubmit={(e) => {
          e.preventDefault()
          // A browser without a date picker shows a plain text field, which accepts anything.
          if (noonOf(field.current.value) === null) {
            field.current.setCustomValidity(`Use a date from ${FIRST_DATE} to ${LAST_DATE}`)
            field.current.reportValidity()
            return
          }
          onFind(field.current.value)
          setOpen(false)
        }}
        onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}
      >
        <input ref={field} type="date" aria-label="Date of your moon" min={FIRST_DATE} max={LAST_DATE} defaultValue={found ?? ''} required onInput={(e) => e.currentTarget.setCustomValidity('')} />
        <button type="submit">Show</button>
        <button type="button" onClick={() => setOpen(false)}>Cancel</button>
      </form>
    )
  }

  return (
    <div className="find">
      <button type="button" ref={opener} onClick={() => setOpen(true)}>Find your moon</button>
      {found && (
        <>
          <button type="button" onClick={async () => setNote({ save: await onSave() })}>
            {note?.save ?? 'Save poster'}
          </button>
          <button type="button" onClick={async () => setNote({ copy: await onCopy() })}>
            {note?.copy ?? 'Copy link'}
          </button>
        </>
      )}
      <span className="unseen" role="status">{note?.copy ?? note?.save}</span>
    </div>
  )
}
