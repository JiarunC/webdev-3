import { useState } from 'react'
import { PHASE_5_PROMPTS } from '../aiPrompts.js'
import { useDelegatedClick, useDomClick } from '../hooks/useDomClick.js'

const TOTAL_PHASES = [1, 2, 3, 4, 5, 6]

export default function DiscoveryStage({
  game,
  phase,
  roundElapsedSec,
  roundIndex,
  gameLength,
  specTier = 'MIN',
  totalScore,
  streakCount,
  aiFacts,
  isAiFactsLoading,
  onJumpToPhase,
  onExitQueue,
}) {
  const [manualSlot, setManualSlot] = useState({
    gameId: null,
    atPhase: 0,
    slot: 'poster',
  })

  let selectedMedia = 'poster'
  if (phase >= 6 && game?.movies?.length > 0) {
    selectedMedia = 'movie-0'
  } else if (phase >= 4 && game?.screenshots?.length > 0) {
    selectedMedia = 'shot-0'
  }

  if (manualSlot.gameId === game?.id) {
    const unlockedShotTrigger = phase >= 4 && manualSlot.atPhase < 4
    const unlockedMovieTrigger = phase >= 6 && manualSlot.atPhase < 6
    if (!unlockedShotTrigger && !unlockedMovieTrigger) {
      selectedMedia = manualSlot.slot
    }
  }

  const exitBtnRef = useDomClick(() => {
    onExitQueue()
  })

  const phaseBarsRef = useDelegatedClick('[data-phase-num]', (target) => {
    const targetNum = Number(target.getAttribute('data-phase-num'))
    if (targetNum > phase && onJumpToPhase) {
      onJumpToPhase(targetNum)
    }
  })

  const filmstripRef = useDelegatedClick('[data-media-slot]', (target) => {
    const slot = target.getAttribute('data-media-slot')
    const unlocked = target.getAttribute('data-unlocked') === 'true'
    if (slot && unlocked) {
      setManualSlot({
        gameId: game?.id,
        atPhase: phase,
        slot,
      })
    }
  })

  const renderViewportContent = () => {
    if (selectedMedia.startsWith('movie-') && phase >= 6) {
      const mIdx = Number(selectedMedia.replace('movie-', '')) || 0
      const movie = game.movies[mIdx] || game.movies[0]
      if (movie) {
        return (
          <video
            key={movie.id}
            className="stage-video"
            src={movie.hdUrl || movie.videoUrl}
            poster={movie.preview}
            controls
            autoPlay
            muted
            playsInline
          />
        )
      }
    }

    if (selectedMedia.startsWith('shot-') && phase >= 4) {
      const sIdx = Number(selectedMedia.replace('shot-', '')) || 0
      const shotUrl = game.screenshots[sIdx] || game.screenshots[0]
      if (shotUrl) {
        return (
          <img
            src={shotUrl}
            alt={game.name}
            className="stage-shot-img"
          />
        )
      }
    }

    const posterClass =
      phase === 1
        ? 'stage-poster-img stage-poster-img--blurred'
        : 'stage-poster-img'
    return <img src={game.poster} alt={game.name} className={posterClass} />
  }

  const queueSlots =
    gameLength === 'Infinite'
      ? null
      : Array.from({ length: Number(gameLength) }, (_, idx) => idx + 1)

  return (
    <section className="discovery-stage">
      <div className="queue-top-bar">
        <div className="queue-progress-group">
          <span className="queue-counter">
            {gameLength === 'Infinite' ? (
              <>
                <span className="ms-icon" aria-hidden="true">all_inclusive</span>
                <span>{roundIndex}</span>
              </>
            ) : (
              <span>{roundIndex} / {gameLength}</span>
            )}
          </span>
          {queueSlots && (
            <div className="queue-pip-strip" aria-hidden="true">
              {queueSlots.map((slotNum) => {
                let pipClass = 'queue-pip'
                if (slotNum < roundIndex) pipClass += ' queue-pip--done'
                else if (slotNum === roundIndex) pipClass += ' queue-pip--current'
                return <span key={slotNum} className={pipClass} />
              })}
            </div>
          )}
        </div>

        <div className="queue-telemetry-right">
          <span
            className="telemetry-chip telemetry-chip--text"
            title={specTier === 'REC' ? 'Recommended Specs' : 'Minimum Specs'}
          >
            <span>{specTier}</span>
          </span>
          <span className="telemetry-chip" title="Streak">
            <span className="ms-icon" aria-hidden="true">local_fire_department</span>
            <span>{streakCount}</span>
          </span>
          <span className="telemetry-chip telemetry-chip--accent" title="Total Score">
            <span className="ms-icon" aria-hidden="true">workspace_premium</span>
            <span>{totalScore.toLocaleString()}</span>
          </span>
          <button
            type="button"
            ref={exitBtnRef}
            className="abort-btn"
            title="Exit Queue"
            aria-label="Exit Queue"
          >
            <span className="ms-icon" aria-hidden="true">close</span>
          </button>
        </div>
      </div>

      <div className="phase-rack-bar">
        <div
          className="phase-bars"
          ref={phaseBarsRef}
          aria-label={`Phase ${phase} of 6`}
        >
          {TOTAL_PHASES.map((num) => {
            let cls = 'phase-bar-segment'
            if (num === phase) cls += ' phase-bar-segment--active'
            else if (num < phase) cls += ' phase-bar-segment--lit'
            const canJump = num > phase
            return (
              <button
                key={num}
                type="button"
                data-phase-num={num}
                className={cls}
                disabled={!canJump}
                title={canJump ? `Skip to Phase ${num}` : `Phase ${num}`}
                aria-label={canJump ? `Skip to Phase ${num}` : `Phase ${num}`}
              />
            )
          })}
        </div>

        <div className="phase-timer-box" title="Round Timer">
          <span className="ms-icon timer-icon" aria-hidden="true">timer</span>
          <span className="timer-digits">{roundElapsedSec.toFixed(1)}s</span>
        </div>
      </div>

      <div className="discovery-main-grid">
        <div className="media-bay">
          <div className="media-viewport">{renderViewportContent()}</div>

          <div className="media-filmstrip" ref={filmstripRef}>
            <button
              type="button"
              data-media-slot="poster"
              data-unlocked="true"
              className={
                selectedMedia === 'poster'
                  ? 'film-slot film-slot--active'
                  : 'film-slot'
              }
              aria-label="Poster"
            >
              <img
                src={game.poster}
                alt=""
                className={
                  phase === 1
                    ? 'film-thumb film-thumb--blurred'
                    : 'film-thumb'
                }
              />
              <span className="film-icon-bar">
                <span className="ms-icon" aria-hidden="true">wallpaper</span>
              </span>
            </button>

            {game.screenshots.slice(0, 5).map((shotUrl, idx) => {
              const slotId = `shot-${idx}`
              const unlocked = phase >= 4
              let cls = 'film-slot'
              if (!unlocked) cls += ' film-slot--locked'
              else if (selectedMedia === slotId) cls += ' film-slot--active'

              return (
                <button
                  key={slotId}
                  type="button"
                  data-media-slot={slotId}
                  data-unlocked={unlocked ? 'true' : 'false'}
                  className={cls}
                  disabled={!unlocked}
                  aria-label="Screenshot"
                >
                  {unlocked ? (
                    <img src={shotUrl} alt="" className="film-thumb" />
                  ) : (
                    <span className="film-locked-fill">
                      <span className="ms-icon" aria-hidden="true">lock</span>
                    </span>
                  )}
                  <span className="film-icon-bar">
                    <span className="ms-icon" aria-hidden="true">image</span>
                  </span>
                </button>
              )
            })}

            {game.movies.slice(0, 2).map((movie, idx) => {
              const slotId = `movie-${idx}`
              const unlocked = phase >= 6
              let cls = 'film-slot'
              if (!unlocked) cls += ' film-slot--locked'
              else if (selectedMedia === slotId) cls += ' film-slot--active'

              return (
                <button
                  key={movie.id || slotId}
                  type="button"
                  data-media-slot={slotId}
                  data-unlocked={unlocked ? 'true' : 'false'}
                  className={cls}
                  disabled={!unlocked}
                  aria-label="Trailer"
                >
                  {unlocked ? (
                    <img src={movie.preview} alt="" className="film-thumb" />
                  ) : (
                    <span className="film-locked-fill">
                      <span className="ms-icon" aria-hidden="true">lock</span>
                    </span>
                  )}
                  <span className="film-icon-bar">
                    <span className="ms-icon" aria-hidden="true">movie</span>
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        <div className="info-rack-col">
          <div className="info-rack">
            <div className="title-module">
              <h1 className="game-title">{game.name}</h1>
            </div>

            <div className="credits-module">
              <div className="spec-row" title="Release Date">
                <span className="ms-icon spec-icon" aria-hidden="true">
                  calendar_today
                </span>
                <span className={phase >= 3 ? 'spec-val' : 'spec-val spec-val--locked'}>
                  {phase >= 3 ? (
                    game.released
                  ) : (
                    <span className="ms-icon" aria-hidden="true">lock</span>
                  )}
                </span>
              </div>
              <div className="spec-row" title="Developer">
                <span className="ms-icon spec-icon" aria-hidden="true">
                  terminal
                </span>
                <span className={phase >= 3 ? 'spec-val' : 'spec-val spec-val--locked'}>
                  {phase >= 3 ? (
                    game.developers
                  ) : (
                    <span className="ms-icon" aria-hidden="true">lock</span>
                  )}
                </span>
              </div>
              <div className="spec-row" title="Publisher">
                <span className="ms-icon spec-icon" aria-hidden="true">
                  domain
                </span>
                <span className={phase >= 3 ? 'spec-val' : 'spec-val spec-val--locked'}>
                  {phase >= 3 ? (
                    game.publishers
                  ) : (
                    <span className="ms-icon" aria-hidden="true">lock</span>
                  )}
                </span>
              </div>
            </div>

            <div
              className="ai-facts-module"
              role="region"
              aria-label="AI Facts"
            >
              <div className="ai-channels-list">
                {PHASE_5_PROMPTS.map((preset, idx) => {
                  const loadedItem = aiFacts?.[idx]
                  return (
                    <div
                      key={preset.id}
                      className="ai-channel-card"
                      role="group"
                      title={preset.label}
                      aria-label={preset.label}
                    >
                      <span className="ms-icon ai-channel-icon" aria-hidden="true">
                        {preset.icon}
                      </span>
                      <div
                        className={
                          phase >= 5
                            ? 'ai-channel-text'
                            : 'ai-channel-text ai-channel-text--locked'
                        }
                      >
                        {phase < 5 ? (
                          <span className="ms-icon" aria-hidden="true">lock</span>
                        ) : isAiFactsLoading && !loadedItem ? (
                          '...'
                        ) : (
                          loadedItem?.text || '-'
                        )}
                      </div>
                    </div>
                  )
                })}

                <div
                  className={
                    phase >= 5
                      ? 'ai-channel-card ai-channel-card--desc'
                      : 'ai-channel-card'
                  }
                  role="group"
                  title="Game Description"
                  aria-label="Game Description"
                >
                  <span className="ms-icon ai-channel-icon" aria-hidden="true">
                    subject
                  </span>
                  <div
                    className={
                      phase >= 5
                        ? 'ai-channel-text'
                        : 'ai-channel-text ai-channel-text--locked'
                    }
                  >
                    {phase < 5 ? (
                      <span className="ms-icon" aria-hidden="true">lock</span>
                    ) : (
                      game.description || '-'
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
