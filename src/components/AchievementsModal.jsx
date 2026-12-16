import { useEffect, useRef } from 'react'
import { ACHIEVEMENTS } from '../data/achievements.js'
import { useDomClick } from '../hooks/useDomClick.js'

export default function AchievementsModal({ unlockedIds, onClose }) {
  const panelRef = useRef(null)
  const unlockedCount = unlockedIds ? unlockedIds.size : 0

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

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
      aria-label="Achievements"
    >
      <div className="locked-modal-panel achievements-modal-panel" ref={panelRef}>
        <header className="locked-modal-header">
          <h2 className="module-heading">
            ACHIEVEMENTS ({unlockedCount} / {ACHIEVEMENTS.length})
          </h2>
          <button
            type="button"
            ref={closeBtnRef}
            className="abort-btn"
            aria-label="Close Achievements"
            title="Close"
          >
            <span className="ms-icon" aria-hidden="true">
              close
            </span>
          </button>
        </header>

        <div className="achievements-modal-body">
          {ACHIEVEMENTS.map((ach) => {
            const isUnlocked = Boolean(unlockedIds && unlockedIds.has(ach.id))
            return (
              <div
                key={ach.id}
                className={
                  isUnlocked
                    ? 'achievement-card achievement-card--unlocked'
                    : 'achievement-card achievement-card--locked'
                }
              >
                <div className="achievement-icon-box" aria-hidden="true">
                  <span className="ms-icon">{ach.icon}</span>
                </div>

                <div className="achievement-copy">
                  <h3 className="achievement-title">{ach.title}</h3>
                  <p className="achievement-desc">{ach.description}</p>
                </div>

                <div
                  className="achievement-status"
                  aria-label={isUnlocked ? 'Unlocked' : 'Locked'}
                  title={isUnlocked ? 'Unlocked' : 'Locked'}
                >
                  <span className="ms-icon" aria-hidden="true">
                    {isUnlocked ? 'check' : 'lock'}
                  </span>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
