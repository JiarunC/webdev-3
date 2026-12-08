import { useEffect, useRef, useState } from 'react'
import { useDomClick } from '../hooks/useDomClick.js'

const PROG_LINKS = {
  'prog 1': 'https://jiarunc.github.io/webdev-1/',
  'prog 2': 'https://jiarunc.github.io/webdev-2/',
}

export default function DevConsoleOverlay({
  onClose,
  onToggleCheats,
  onPrefillStorage,
}) {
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
    const normalized = command.trim().toLowerCase().replace(/\s+/g, ' ')
    setCommand('')

    if (normalized === 'cheats') {
      onToggleCheats()
      onClose()
    } else if (normalized === 'prefill') {
      if (onPrefillStorage) {
        onPrefillStorage()
      }
      onClose()
    } else if (PROG_LINKS[normalized]) {
      window.open(PROG_LINKS[normalized], '_blank', 'noopener,noreferrer')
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
