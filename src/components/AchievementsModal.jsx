import { useEffect, useRef, useState } from 'react'
import { ACHIEVEMENTS } from '../data/achievements.js'
import { useDelegatedClick, useDomClick } from '../hooks/useDomClick.js'

const THEME_OPTIONS = [
  {
    id: 'default',
    title: 'Default',
    description: 'The default theme',
    requiredAchievements: 0,
    icon: 'tune',
  },
  {
    id: 'christmas',
    title: 'Christmas',
    description: 'Unlock by getting 5 achievements',
    requiredAchievements: 5,
    icon: 'park',
  },
  {
    id: 'snow',
    title: 'Snow',
    description: 'Unlock by getting 10 achievements',
    requiredAchievements: 10,
    icon: 'ac_unit',
  },
]

export default function AchievementsModal({
  unlockedIds,
  activeTheme = 'default',
  onChangeTheme,
  themePulseSeen,
  onAcknowledgeThemesTab,
  onClose,
}) {
  const [activeTab, setActiveTab] = useState('achievements')
  const panelRef = useRef(null)
  const unlockedCount = unlockedIds ? unlockedIds.size : 0

  const seenTabs = themePulseSeen?.tab || []
  const seenThemes = themePulseSeen?.theme || []
  const shouldPulseThemesTab =
    activeTab !== 'themes' &&
    ((unlockedCount >= 5 && !seenTabs.includes('christmas')) ||
      (unlockedCount >= 10 && !seenTabs.includes('snow')))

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

  const modalTabsRef = useDelegatedClick('[data-modal-tab]', (target) => {
    const picked = target.getAttribute('data-modal-tab')
    if (picked === 'achievements') {
      setActiveTab('achievements')
    } else if (picked === 'themes') {
      setActiveTab('themes')
      if (onAcknowledgeThemesTab) {
        onAcknowledgeThemesTab()
      }
    }
  })

  const themeListRef = useDelegatedClick('[data-theme-option]', (target) => {
    const picked = target.getAttribute('data-theme-option')
    if (!picked || !onChangeTheme) return
    const found = THEME_OPTIONS.find((item) => item.id === picked)
    if (found && unlockedCount >= found.requiredAchievements) {
      onChangeTheme(found.id)
    }
  })

  let themesTabClass =
    activeTab === 'themes'
      ? 'locked-modal-tab locked-modal-tab--active'
      : 'locked-modal-tab'
  if (shouldPulseThemesTab) {
    themesTabClass += ' locked-modal-tab--pulse'
  }

  return (
    <div
      className="modal-backdrop"
      ref={backdropRef}
      role="dialog"
      aria-modal="true"
      aria-label="Achievements and Themes"
    >
      <div className="locked-modal-panel achievements-modal-panel" ref={panelRef}>
        <header className="locked-modal-header">
          <h2 className="module-heading">
            {activeTab === 'themes'
              ? 'THEMES'
              : `ACHIEVEMENTS (${unlockedCount} / ${ACHIEVEMENTS.length})`}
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

        <div className="locked-modal-tabs" ref={modalTabsRef}>
          <button
            type="button"
            data-modal-tab="achievements"
            className={
              activeTab === 'achievements'
                ? 'locked-modal-tab locked-modal-tab--active'
                : 'locked-modal-tab'
            }
          >
            <span>ACHIEVEMENTS</span>
          </button>

          <button
            type="button"
            data-modal-tab="themes"
            className={themesTabClass}
          >
            <span>THEMES</span>
          </button>
        </div>

        {activeTab === 'achievements' ? (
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
        ) : (
          <div className="achievements-modal-body" ref={themeListRef}>
            {THEME_OPTIONS.map((theme) => {
              const isUnlocked = unlockedCount >= theme.requiredAchievements
              const isActive = isUnlocked && activeTheme === theme.id
              const shouldPulseCard =
                isUnlocked &&
                (theme.id === 'christmas' || theme.id === 'snow') &&
                !seenThemes.includes(theme.id)

              let cardClass = 'achievement-card theme-option-card'
              if (!isUnlocked) {
                cardClass += ' achievement-card--locked'
              } else if (isActive) {
                cardClass += ' achievement-card--unlocked theme-option-card--active'
              } else {
                cardClass += ' theme-option-card--unlocked'
              }
              if (shouldPulseCard) {
                cardClass += ' theme-option-card--pulse'
              }

              return (
                <button
                  key={theme.id}
                  type="button"
                  data-theme-option={theme.id}
                  disabled={!isUnlocked}
                  aria-pressed={isActive}
                  className={cardClass}
                >
                  <span className="achievement-icon-box" aria-hidden="true">
                    <span className="ms-icon">{theme.icon}</span>
                  </span>

                  <span className="achievement-copy">
                    <span className="achievement-title">{theme.title}</span>
                    <span className="achievement-desc">{theme.description}</span>
                  </span>

                  <span
                    className="achievement-status"
                    aria-label={
                      !isUnlocked
                        ? 'Locked'
                        : isActive
                          ? 'Active'
                          : 'Unlocked'
                    }
                  >
                    <span className="ms-icon" aria-hidden="true">
                      {!isUnlocked
                        ? 'lock'
                        : isActive
                          ? 'check_box'
                          : 'check_box_outline_blank'}
                    </span>
                  </span>
                </button>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
