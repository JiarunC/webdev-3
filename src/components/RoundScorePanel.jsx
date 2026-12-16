import { useEffect, useRef, useState } from 'react'
import { useDomClick } from '../hooks/useDomClick.js'
import { BINARY_CHANNEL_LABELS } from '../utils/scoring.js'

export default function RoundScorePanel({
  game,
  result,
  totalScore,
  roundIndex,
  gameLength,
  specTier = 'MIN',
  binaryLabels = false,
  onNextRound,
}) {
  const [infoPinned, setInfoPinned] = useState(false)
  const infoWrapRef = useRef(null)

  const isFinalGameOfFixedSession =
    gameLength !== 'Infinite' && roundIndex >= Number(gameLength)

  useEffect(() => {
    if (!infoPinned) return undefined
    const handleOutsidePointerDown = (event) => {
      if (infoWrapRef.current && !infoWrapRef.current.contains(event.target)) {
        setInfoPinned(false)
      }
    }
    document.addEventListener('pointerdown', handleOutsidePointerDown)
    return () =>
      document.removeEventListener('pointerdown', handleOutsidePointerDown)
  }, [infoPinned])

  const infoBtnRef = useDomClick(() => {
    setInfoPinned((prev) => !prev)
  })

  const handleSubmit = (event) => {
    event.preventDefault()
    onNextRound()
  }

  const noGuessMade = result.skipped && !result.hasPriorGuess
  const byBrand = game.specs.byBrand || {}
  const guessedBrand = noGuessMade ? null : result.guessGpu?.manufacturer
  const defaultOriginalGpu =
    game.specs.explicitGpus?.find((g) => g.manufacturer === 'NVIDIA') ||
    game.specs.explicitGpus?.[0] ||
    game.specs.primaryGpu

  // Always display the brand-matched target GPU when a guess was made
  const matchedBrandGpu = noGuessMade
    ? defaultOriginalGpu
    : result.breakdown.closestGpu ||
      (guessedBrand && byBrand[guessedBrand]) ||
      defaultOriginalGpu

  const explicitGpus = Array.isArray(game.specs.explicitGpus)
    ? game.specs.explicitGpus
    : []
  const isBrandInOriginal =
    !guessedBrand ||
    explicitGpus.length === 0 ||
    explicitGpus.some((g) => g.manufacturer === guessedBrand)
  const showBrandInfo = !noGuessMade && Boolean(guessedBrand) && !isBrandInOriginal
  const brandInfoMessage = guessedBrand
    ? `This game doesn't officially list a GPU for ${guessedBrand}. This is the closest equivalent available.`
    : ''

  let badgeClass = 'result-badge result-badge--wrong'
  if (result.skipped) {
    badgeClass = 'result-badge result-badge--skipped'
  } else if (result.isCorrect) {
    badgeClass = 'result-badge result-badge--correct'
  }

  let badgeLabel = `P${result.finalPhase}`
  if (result.skipped) {
    badgeLabel = result.hasPriorGuess
      ? `SKIPPED (P${result.finalPhase})`
      : 'SKIPPED'
  }

  const partClass = binaryLabels ? 'comp-part comp-part--binary' : 'comp-part'

  return (
    <form className="round-score-panel" onSubmit={handleSubmit}>
      <header className="result-header-bar">
        <h1 className="result-game-title">{game.name}</h1>
        <div className="result-badges-group">
          <span className="result-tier-tag">
            <span>{specTier}</span>
          </span>
          <span className={badgeClass}>
            <span>{badgeLabel}</span>
          </span>
        </div>
      </header>

      {result.masteredP1P2 && (
        <div className="mastery-notice">
          <span className="ms-icon" aria-hidden="true">lock</span>
          <span>RETIRED FROM {specTier} QUEUE</span>
        </div>
      )}

      <div className="score-headline-grid">
        <div className="big-score-box">
          <span className="big-score-label">ROUND</span>
          <span className="big-score-num">
            +{result.breakdown.roundScore.toLocaleString()}
          </span>
        </div>
        <div className="big-score-box">
          <span className="big-score-label">TOTAL</span>
          <span className="big-score-num big-score-num--total">
            {totalScore.toLocaleString()}
          </span>
        </div>
      </div>

      <div className="comparison-table">
        <div className="comp-row comp-row--head">
          <span>SPEC</span>
          <span>GUESS</span>
          <span>ACTUAL ({specTier})</span>
          <span>POINTS</span>
        </div>

        <div className="comp-row">
          <span className={partClass}>
            {binaryLabels ? BINARY_CHANNEL_LABELS.GPU : 'GPU'}
          </span>
          <span className="comp-guess">
            {noGuessMade ? '-' : result.guessGpu.shortModel}
          </span>
          <span className="comp-actual comp-actual--with-info">
            <span>{matchedBrandGpu?.shortModel || '-'}</span>
            {showBrandInfo && (
              <span className="gpu-info-wrap" ref={infoWrapRef}>
                <button
                  type="button"
                  ref={infoBtnRef}
                  className="gpu-info-btn"
                  aria-label={brandInfoMessage}
                  aria-expanded={infoPinned}
                >
                  <span className="ms-icon" aria-hidden="true">
                    info
                  </span>
                </button>
                <span
                  role="tooltip"
                  className={
                    infoPinned
                      ? 'gpu-info-popover gpu-info-popover--open'
                      : 'gpu-info-popover'
                  }
                >
                  {brandInfoMessage}
                </span>
              </span>
            )}
          </span>
          <span className="comp-pts">{result.breakdown.gpuPoints}</span>
        </div>

        <div className="comp-row">
          <span className={partClass}>
            {binaryLabels ? BINARY_CHANNEL_LABELS.RAM : 'RAM'}
          </span>
          <span className="comp-guess">
            {noGuessMade ? '-' : `${result.guessMemGb} GB`}
          </span>
          <span className="comp-actual">{game.specs.memoryGb} GB</span>
          <span className="comp-pts">{result.breakdown.memPoints}</span>
        </div>

        <div className="comp-row">
          <span className={partClass}>
            {binaryLabels ? BINARY_CHANNEL_LABELS.DISK : 'DISK'}
          </span>
          <span className="comp-guess">
            {noGuessMade ? '-' : `${result.guessStorageGb} GB`}
          </span>
          <span className="comp-actual">{game.specs.storageGb} GB</span>
          <span className="comp-pts">{result.breakdown.storagePoints}</span>
        </div>
      </div>

      <div className="deduction-strip">
        <div className="ledger-cell" title="Accuracy">
          <span className="ms-icon ledger-icon" aria-hidden="true">gps_fixed</span>
          <span className="ledger-v">+{result.breakdown.accuracyPoints}</span>
        </div>
        <div className="ledger-cell" title="Phase Deduction">
          <span className="ms-icon ledger-icon" aria-hidden="true">layers</span>
          <span className="ledger-v ledger-v--neg">
            -{result.breakdown.phaseDeduction}
          </span>
        </div>
        <div className="ledger-cell" title="Time Deduction">
          <span className="ms-icon ledger-icon" aria-hidden="true">timer</span>
          <span className="ledger-v ledger-v--neg">
            -{result.breakdown.timeDeduction}
          </span>
        </div>
        <div className="ledger-cell" title="Streak Bonus">
          <span className="ms-icon ledger-icon" aria-hidden="true">
            local_fire_department
          </span>
          <span className="ledger-v ledger-v--accent">
            +{result.breakdown.streakBonus}
            {result.breakdown.streakBonusPhase
              ? ` (P${result.breakdown.streakBonusPhase})`
              : ''}
          </span>
        </div>
      </div>

      <button
        type="submit"
        className="primary-action-btn"
        aria-label={isFinalGameOfFixedSession ? 'Finish' : 'Next'}
        title={isFinalGameOfFixedSession ? 'Finish' : 'Next'}
      >
        <span className="ms-icon" aria-hidden="true">arrow_forward</span>
      </button>
    </form>
  )
}
