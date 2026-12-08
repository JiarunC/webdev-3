import { useEffect, useRef, useState } from 'react'
import { useDomClick } from '../hooks/useDomClick.js'

export default function DevConsoleOverlay({ onClose, onToggleCheats }) {
  const [command, setCommand] = useState('')
  const inputRef = useRef(null)

  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.focus()
    }
  }, [])

  const backdropRef = useDomClick((event) => {
    if (event.target === event.currentTarget) {
      onClose()
    }
  })

  const handleSubmit = (event) => {
    event.preventDefault()
    const normalized = command.trim().toLowerCase()
    setCommand('')
    if (normalized === 'cheats') {
      onToggleCheats()
      onClose()
    }
  }

  return (
    <div className="dev-console-backdrop" ref={backdropRef}>
      <form className="dev-console-form" onSubmit={handleSubmit}>
        <input
          ref={inputRef}
          type="text"
          className="dev-console-input"
          value={command}
          onChange={(e) => setCommand(e.target.value)}
          aria-label="Developer console"
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
        />
      </form>
    </div>
  )
}
