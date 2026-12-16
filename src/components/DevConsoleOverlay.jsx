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
  onClearStorage,
  onAchieveCommand,
  onSetAffinity,
  commandHistory = [],
  onRecordCommand,
}) {
  const [command, setCommand] = useState('')
  const [historyIndex, setHistoryIndex] = useState(-1)
  const draftRef = useRef('')
  const inputRef = useRef(null)

  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.focus()
    }
  }, [])

  const moveCaretToEnd = (text) => {
    window.requestAnimationFrame(() => {
      if (inputRef.current) {
        const end = text.length
        inputRef.current.setSelectionRange(end, end)
      }
    })
  }

  const backdropRef = useDomClick((event) => {
    if (event.target === event.currentTarget) {
      onClose()
    }
  })

  const handleChange = (event) => {
    const val = event.target.value
    setCommand(val)
    if (historyIndex === -1) {
      draftRef.current = val
    }
  }

  const handleKeyDown = (event) => {
    if (event.key === 'ArrowUp') {
      event.preventDefault()
      if (commandHistory.length === 0) return

      let nextIndex = historyIndex
      if (historyIndex === -1) {
        draftRef.current = command
        nextIndex = commandHistory.length - 1
      } else if (historyIndex > 0) {
        nextIndex = historyIndex - 1
      }

      const nextVal = commandHistory[nextIndex] || ''
      setHistoryIndex(nextIndex)
      setCommand(nextVal)
      moveCaretToEnd(nextVal)
    } else if (event.key === 'ArrowDown') {
      event.preventDefault()
      if (historyIndex === -1) return

      if (historyIndex < commandHistory.length - 1) {
        const nextIndex = historyIndex + 1
        const nextVal = commandHistory[nextIndex] || ''
        setHistoryIndex(nextIndex)
        setCommand(nextVal)
        moveCaretToEnd(nextVal)
      } else {
        const restored = draftRef.current
        setHistoryIndex(-1)
        setCommand(restored)
        moveCaretToEnd(restored)
      }
    }
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    const rawTrimmed = command.trim()
    if (rawTrimmed && onRecordCommand) {
      onRecordCommand(rawTrimmed)
    }

    const normalized = rawTrimmed.toLowerCase().replace(/\s+/g, ' ')
    setCommand('')
    setHistoryIndex(-1)
    draftRef.current = ''

    if (normalized === 'cheats') {
      onToggleCheats()
      onClose()
    } else if (normalized === 'prefill') {
      if (onPrefillStorage) {
        onPrefillStorage()
      }
      onClose()
    } else if (normalized === 'clear') {
      if (onClearStorage) {
        onClearStorage()
      }
      onClose()
    } else if (
      normalized === 'achieve 5' ||
      normalized === 'achieve 10' ||
      normalized === 'achieve 0'
    ) {
      const targetCount = Number(normalized.split(' ')[1])
      if (onAchieveCommand) {
        onAchieveCommand(targetCount)
      }
      onClose()
    } else if (
      normalized === 'setaffinity r' ||
      normalized === 'setaffinity g' ||
      normalized === 'setaffinity b'
    ) {
      const colorCode = normalized.split(' ')[1]
      if (onSetAffinity) {
        onSetAffinity(colorCode)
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
          onChange={handleChange}
          onKeyDown={handleKeyDown}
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
