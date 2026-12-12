export default function SessionSummary({
  gameLength,
  difficulty,
  specTier = 'MIN',
  totalScore,
  history,
  averageOutcome,
  onReturnToSetup,
}) {
  const gamesPlayed = history.length
  const perGameAvg =
    gamesPlayed > 0 ? Math.round(totalScore / gamesPlayed) : 0
  const rightCount = history.filter((h) => h.isCorrect).length

  const handleSubmit = (event) => {
    event.preventDefault()
    onReturnToSetup()
  }

  return (
    <form className="session-summary-rack" onSubmit={handleSubmit}>
      <header className="chassis-bar">
        <h1 className="brand-title">RESULTS</h1>
        <div className="chassis-specs">
          <span
            className={
              gameLength === 'Infinite'
                ? 'chassis-tag'
                : 'chassis-tag chassis-tag--text'
            }
            title={gameLength === 'Infinite' ? 'Infinite Rounds' : 'Rounds'}
          >
            {gameLength === 'Infinite' ? (
              <>
                <span
                  className="ms-icon chassis-tag-inline-icon"
                  aria-hidden="true"
                >
                  all_inclusive
                </span>
                <span>({gamesPlayed})</span>
              </>
            ) : (
              <span>{gameLength}</span>
            )}
          </span>
          <span className="chassis-tag chassis-tag--text">
            <span>{difficulty.toUpperCase()}</span>
          </span>
          <span className="chassis-tag chassis-tag--tier chassis-tag--text">
            <span>{specTier}</span>
          </span>
        </div>
      </header>

      {averageOutcome?.improved && (
        <div className="congrats-banner" role="status" aria-label="Lifetime Average">
          <h2 className="congrats-heading">
            <span className="ms-icon" aria-hidden="true">trending_up</span>
            <span>NEW HIGH LIFETIME AVERAGE</span>
          </h2>
          <div className="congrats-stats">
            <span>{averageOutcome.previousAverage.toLocaleString()}</span>
            <span className="ms-icon" aria-hidden="true">arrow_forward</span>
            <span>{averageOutcome.newAverage.toLocaleString()}</span>
          </div>
        </div>
      )}

      {averageOutcome?.saved && !averageOutcome?.improved && (
        <div className="benchmark-note" aria-label="Lifetime Average">
          <span>
            LIFETIME AVERAGE: {averageOutcome.newAverage.toLocaleString()}
          </span>
        </div>
      )}

      <div className="summary-metrics-grid">
        <div className="big-score-box">
          <span className="big-score-label">TOTAL</span>
          <span className="big-score-num">{totalScore.toLocaleString()}</span>
        </div>
        <div className="big-score-box">
          <span className="big-score-label">MEAN</span>
          <span className="big-score-num">{perGameAvg.toLocaleString()}</span>
        </div>
        <div className="big-score-box">
          <span className="big-score-label">HITS</span>
          <span className="big-score-num">
            {rightCount}/{gamesPlayed}
          </span>
        </div>
      </div>

      <div className="history-ledger">
        {history.map((item, idx) => (
          <div key={`${item.gameId}-${idx}`} className="history-row">
            <span>{idx + 1}</span>
            <span className="history-title">{item.gameName}</span>
            <span>
              {item.skipped
                ? item.hasPriorGuess
                  ? `SKIP (P${item.finalPhase})`
                  : 'SKIP'
                : item.isCorrect
                  ? `P${item.finalPhase}`
                  : '-'}
            </span>
            <span className="history-pts">+{item.score.toLocaleString()}</span>
          </div>
        ))}
      </div>

      <button
        type="submit"
        className="primary-action-btn"
        aria-label="Play Again"
        title="Play Again"
      >
        <span className="ms-icon icon-optical-replay" aria-hidden="true">
          replay
        </span>
      </button>
    </form>
  )
}
