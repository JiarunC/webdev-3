import { useEffect, useRef, useState } from 'react'
import { useDomClick } from '../hooks/useDomClick.js'
import { fetchGameSummaryById } from '../services/rawgService.js'
import {
  cacheLockedGameDetails,
  getLockedGamesEntries,
} from '../services/storageService.js'

export default function LockedGamesModal({ onClose }) {
  const [{ entries, missingIds }] = useState(() => getLockedGamesEntries())
  const [games, setGames] = useState(entries)
  const panelRef = useRef(null)

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  useEffect(() => {
    if (missingIds.length === 0) return undefined
    let active = true

    Promise.all(
      missingIds.map((id) =>
        fetchGameSummaryById(id)
          .then((summary) => {
            cacheLockedGameDetails(summary)
            return summary
          })
          .catch(() => null)
      )
    ).then((fetched) => {
      if (!active) return
      const byId = new Map(
        fetched.filter(Boolean).map((item) => [Number(item.id), item])
      )
      if (byId.size > 0) {
        setGames((prev) =>
          prev.map((entry) => byId.get(Number(entry.id)) || entry)
        )
      }
    })

    return () => {
      active = false
    }
  }, [missingIds])

  const backdropRef = useDomClick((event) => {
    if (panelRef.current && !panelRef.current.contains(event.target)) {
      onClose()
    }
  })

  const closeBtnRef = useDomClick(() => {
    onClose()
  })

  return (
    <div
      className="modal-backdrop"
      ref={backdropRef}
      role="dialog"
      aria-modal="true"
      aria-label="Locked Games"
    >
      <div className="locked-modal-panel" ref={panelRef}>
        <header className="locked-modal-header">
          <h2 className="module-heading">LOCKED GAMES ({games.length})</h2>
          <button
            type="button"
            ref={closeBtnRef}
            className="abort-btn"
            aria-label="Close Locked Games"
            title="Close"
          >
            <span className="ms-icon" aria-hidden="true">close</span>
          </button>
        </header>

        <div className="locked-modal-body">
          {games.length === 0 ? (
            <div className="locked-modal-empty">-</div>
          ) : (
            games.map((game) => (
              <div key={game.id} className="locked-game-item">
                {game.poster ? (
                  <img
                    src={game.poster}
                    alt=""
                    className="locked-game-thumb"
                  />
                ) : (
                  <div className="locked-game-thumb locked-game-thumb--placeholder" />
                )}
                <span className="locked-game-name">{game.name}</span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
