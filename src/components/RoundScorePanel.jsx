export default function RoundScorePanel({
  game,
  result,
  totalScore,
  roundIndex,
  gameLength,
  onNextRound,
}) {
  const isFinalGameOfFixedSession =
    gameLength !== 'Infinite' && roundIndex >= Number(gameLength)

  const handleSubmit = (event) => {
    event.preventDefault()
    onNextRound()
  }

  const noGuessMade = result.skipped && !result.hasPriorGuess
  const byBrand = game.specs.byBrand || {}
  const guessedBrand = noGuessMade ? null : result.guessGpu?.manufacturer
  const matchedBrandGpu =
    (guessedBrand && byBrand[guessedBrand]) ||
    result.breakdown.closestGpu ||
    game.specs.primaryGpu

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

  return (
    <form className="round-score-panel" onSubmit={handleSubmit}>
      <header className="result-header-bar">
        <h1 className="result-game-title">{game.name}</h1>
        <span className={badgeClass}>{badgeLabel}</span>
      </header>

      {result.masteredP1P2 && (
        <div className="mastery-notice">
          <span className="ms-icon" aria-hidden="true">lock</span>
          <span>RETIRED FROM QUEUE</span>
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
          <span>ACTUAL</span>
          <span>POINTS</span>
        </div>

        <div className="comp-row">
          <span className="comp-part">GPU</span>
          <span className="comp-guess">
            {noGuessMade ? '-' : result.guessGpu.shortModel}
          </span>
          <span className="comp-actual">
            {matchedBrandGpu?.shortModel || '-'}
          </span>
          <span className="comp-pts">{result.breakdown.gpuPoints}</span>
        </div>

        <div className="comp-row">
          <span className="comp-part">RAM</span>
          <span className="comp-guess">
            {noGuessMade ? '-' : `${result.guessMemGb} GB`}
          </span>
          <span className="comp-actual">{game.specs.memoryGb} GB</span>
          <span className="comp-pts">{result.breakdown.memPoints}</span>
        </div>

        <div className="comp-row">
          <span className="comp-part">DISK</span>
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

      <button type="submit" className="primary-action-btn">
        <span className="ms-icon" aria-hidden="true">arrow_forward</span>
        <span>{isFinalGameOfFixedSession ? 'FINISH' : 'NEXT'}</span>
      </button>
    </form>
  )
}
