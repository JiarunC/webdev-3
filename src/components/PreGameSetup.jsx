import { useState } from 'react'
import { useDomClick } from '../hooks/useDomClick.js'
import { getSavedAverageForSetting } from '../services/storageService.js'
import AchievementsModal from './AchievementsModal.jsx'
import LockedGamesModal from './LockedGamesModal.jsx'

const LENGTH_OPTIONS = [
  { value: '5', label: '5', isIcon: false },
  { value: '10', label: '10', isIcon: false },
  { value: 'Infinite', label: 'all_inclusive', isIcon: true },
]

const DIFFICULTY_OPTIONS = [
  { value: 'Casual', label: 'CASUAL' },
  { value: 'Normal', label: 'NORMAL' },
  { value: 'Hard', label: 'HARD' },
]

const SPEC_TIER_OPTIONS = [
  { value: 'MIN', label: 'MINIMUM' },
  { value: 'REC', label: 'RECOMMENDED' },
]

export default function PreGameSetup({
  gameLength,
  difficulty,
  specTier,
  onChangeLength,
  onChangeDifficulty,
  onChangeSpecTier,
  onStartQueue,
  lockedCount,
  unlockedAchievements,
  activeTheme,
  onChangeTheme,
  themePulseSeen,
  onAcknowledgeAchievementButton,
  onAcknowledgeThemesTab,
  isBooting,
}) {
  const [showLockedModal, setShowLockedModal] = useState(false)
  const [showAchievementsModal, setShowAchievementsModal] = useState(false)
  const storedAvg = getSavedAverageForSetting(gameLength, difficulty, specTier)
  const achievementCount = unlockedAchievements ? unlockedAchievements.size : 0
  const seenButtons = themePulseSeen?.button || []
  const shouldPulseAchievementsBtn =
    (achievementCount >= 5 && !seenButtons.includes('christmas')) ||
    (achievementCount >= 10 && !seenButtons.includes('snow'))

  const achievementsTagRef = useDomClick(() => {
    if (onAcknowledgeAchievementButton) {
      onAcknowledgeAchievementButton()
    }
    setShowAchievementsModal(true)
  })

  const lockedTagRef = useDomClick(() => {
    setShowLockedModal(true)
  })

  const handleSubmit = (event) => {
    event.preventDefault()
    onStartQueue()
  }

  return (
    <>
      <form className="setup-rack" onSubmit={handleSubmit}>
        <header className="chassis-bar">
          <h1 className="brand-title">SPEC GUESSER</h1>
          <div className="chassis-specs">
            <button
              type="button"
              ref={achievementsTagRef}
              className={
                shouldPulseAchievementsBtn
                  ? 'chassis-tag chassis-tag--clickable chassis-tag--achievements chassis-tag--pulse'
                  : 'chassis-tag chassis-tag--clickable chassis-tag--achievements'
              }
              title="Achievements"
              aria-label="Achievements"
            >
              <span className="ms-icon" aria-hidden="true">trophy</span>
              <span>{achievementCount}</span>
            </button>
            <button
              type="button"
              ref={lockedTagRef}
              className="chassis-tag chassis-tag--clickable"
              title="Locked Games"
              aria-label="Locked Games"
            >
              <span className="ms-icon" aria-hidden="true">lock</span>
              <span>{lockedCount}</span>
            </button>
            <span
              className="chassis-tag chassis-tag--accent"
              title="Lifetime Average"
              aria-label="Lifetime Average"
            >
              <span className="ms-icon" aria-hidden="true">equalizer</span>
              <span>
                {gameLength === 'Infinite'
                  ? '-'
                  : storedAvg !== null
                    ? storedAvg.toLocaleString()
                    : '--'}
              </span>
            </span>
          </div>
        </header>

        <div className="setup-grid">
          <div className="setup-module">
            <h2 className="module-heading">ROUNDS</h2>
            <div className="switch-bank">
              {LENGTH_OPTIONS.map((opt) => (
                <label
                  key={opt.value}
                  className={
                    String(gameLength) === opt.value
                      ? 'rack-switch rack-switch--active'
                      : 'rack-switch'
                  }
                >
                  <input
                    type="radio"
                    name="queueLength"
                    value={opt.value}
                    checked={String(gameLength) === opt.value}
                    onChange={(e) =>
                      onChangeLength(
                        e.target.value === 'Infinite'
                          ? 'Infinite'
                          : Number(e.target.value)
                      )
                    }
                  />
                  {opt.isIcon ? (
                    <span className="ms-icon switch-icon" aria-label="Infinite">
                      {opt.label}
                    </span>
                  ) : (
                    <span className="switch-main">{opt.label}</span>
                  )}
                </label>
              ))}
            </div>
          </div>

          <div className="setup-module">
            <h2 className="module-heading">DIFFICULTY</h2>
            <div className="switch-bank">
              {DIFFICULTY_OPTIONS.map((opt) => (
                <label
                  key={opt.value}
                  className={
                    difficulty === opt.value
                      ? 'rack-switch rack-switch--active'
                      : 'rack-switch'
                  }
                >
                  <input
                    type="radio"
                    name="difficulty"
                    value={opt.value}
                    checked={difficulty === opt.value}
                    onChange={(e) => onChangeDifficulty(e.target.value)}
                  />
                  <span className="switch-main">{opt.label}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="setup-module">
            <h2 className="module-heading">SPEC REQUIREMENTS</h2>
            <div className="switch-bank switch-bank--two">
              {SPEC_TIER_OPTIONS.map((opt) => (
                <label
                  key={opt.value}
                  className={
                    specTier === opt.value
                      ? 'rack-switch rack-switch--active'
                      : 'rack-switch'
                  }
                >
                  <input
                    type="radio"
                    name="specTier"
                    value={opt.value}
                    checked={specTier === opt.value}
                    onChange={(e) => onChangeSpecTier(e.target.value)}
                  />
                  <span className="switch-main">{opt.label}</span>
                </label>
              ))}
            </div>
          </div>
        </div>

        <button
          type="submit"
          className="primary-action-btn"
          disabled={isBooting}
          aria-label="Start"
          title="Start"
        >
          <span className="ms-icon" aria-hidden="true">
            {isBooting ? 'hourglass_empty' : 'play_arrow'}
          </span>
        </button>
      </form>

      {showLockedModal && (
        <LockedGamesModal
          key={lockedCount}
          initialTier={specTier}
          onClose={() => setShowLockedModal(false)}
        />
      )}

      {showAchievementsModal && (
        <AchievementsModal
          unlockedIds={unlockedAchievements}
          activeTheme={activeTheme}
          onChangeTheme={onChangeTheme}
          themePulseSeen={themePulseSeen}
          onAcknowledgeThemesTab={onAcknowledgeThemesTab}
          onClose={() => setShowAchievementsModal(false)}
        />
      )}
    </>
  )
}
