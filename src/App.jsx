import { useCallback, useEffect, useRef, useState } from 'react'
import './App.css'
import DebugSidebar from './components/DebugSidebar.jsx'
import DevConsoleOverlay from './components/DevConsoleOverlay.jsx'
import DiscoveryStage from './components/DiscoveryStage.jsx'
import HardwareControls from './components/HardwareControls.jsx'
import PreGameSetup from './components/PreGameSetup.jsx'
import RoundScorePanel from './components/RoundScorePanel.jsx'
import SessionSummary from './components/SessionSummary.jsx'
import { loadGpuCatalog } from './data/gpuService.js'
import { useDomClick } from './hooks/useDomClick.js'
import { fetchPhase5GameFacts, fetchWrongGuessSnark } from './services/aiService.js'
import { fetchValidRandomGame } from './services/rawgService.js'
import {
  getDominantGpuBrand,
  getLockedGameIds,
  recordCompletedSessionScore,
  recordGpuBrandPick,
  saveLockedGame,
} from './services/storageService.js'
import {
  calculateFinalRoundScore,
  evaluateGuessAccuracy,
} from './utils/scoring.js'

const INITIAL_FIELD_STATUS = {
  gpu: 'idle',
  memory: 'idle',
  storage: 'idle',
}

const INITIAL_RAM_BOUNDS = { min: 1, max: 64 }
const INITIAL_DISK_BOUNDS = { min: 1, max: 250 }

export default function App() {
  const [gpuCatalog, setGpuCatalog] = useState([])
  const [isBooting, setIsBooting] = useState(true)
  const [lockedIds, setLockedIds] = useState(() => getLockedGameIds())
  const [dominantBrand, setDominantBrand] = useState(() => getDominantGpuBrand())

  const [gameLength, setGameLength] = useState(10)
  const [difficulty, setDifficulty] = useState('Casual')

  const [screen, setScreen] = useState('setup')
  const [errorMessage, setErrorMessage] = useState('')

  const [roundIndex, setRoundIndex] = useState(1)
  const [totalScore, setTotalScore] = useState(0)
  const [streakPhases, setStreakPhases] = useState([])
  const [history, setHistory] = useState([])
  const [averageOutcome, setAverageOutcome] = useState(null)

  const [currentGame, setCurrentGame] = useState(null)
  const [phase, setPhase] = useState(1)
  const [roundElapsedSec, setRoundElapsedSec] = useState(0)
  const [debugMode, setDebugMode] = useState(false)
  const [debugOpen, setDebugOpen] = useState(true)
  const [consoleOpen, setConsoleOpen] = useState(false)

  const [selectedGpu, setSelectedGpu] = useState(null)
  const [guessedGpuIds, setGuessedGpuIds] = useState(() => new Set())
  const [memoryGb, setMemoryGb] = useState(8)
  const [storageGb, setStorageGb] = useState(40)
  const [ramBounds, setRamBounds] = useState(INITIAL_RAM_BOUNDS)
  const [diskBounds, setDiskBounds] = useState(INITIAL_DISK_BOUNDS)
  const [fieldStatus, setFieldStatus] = useState(INITIAL_FIELD_STATUS)
  const [lastSubmittedGuess, setLastSubmittedGuess] = useState(null)

  const [aiFacts, setAiFacts] = useState(null)
  const [isAiFactsLoading, setIsAiFactsLoading] = useState(false)
  const [snarkText, setSnarkText] = useState('')
  const [isSnarkLoading, setIsSnarkLoading] = useState(false)

  const [lastRoundResult, setLastRoundResult] = useState(null)

  const usedIdsRef = useRef(new Set())
  const prefetchedNextGameRef = useRef(null)
  const aiFactsCacheRef = useRef(new Map())
  const snarkReqIdRef = useRef(0)

  useEffect(() => {
    let mounted = true
    loadGpuCatalog().then((list) => {
      if (!mounted) return
      setGpuCatalog(list)
      const defaultGpu =
        list.find((g) => g.name.includes('GTX 1060 6 GB')) ||
        list[Math.floor(list.length / 2)] ||
        list[0]
      setSelectedGpu(defaultGpu || null)
      setIsBooting(false)
    })
    return () => {
      mounted = false
    }
  }, [])

  // Global listener for ` (backtick) to toggle dev console overlay
  useEffect(() => {
    const handleGlobalKeyDown = (event) => {
      if (event.key === '`' || (!event.shiftKey && event.code === 'Backquote')) {
        event.preventDefault()
        setConsoleOpen((prev) => !prev)
      } else if (event.key === 'Escape') {
        setConsoleOpen(false)
      }
    }
    window.addEventListener('keydown', handleGlobalKeyDown)
    return () => window.removeEventListener('keydown', handleGlobalKeyDown)
  }, [])

  const handleToggleCheats = useCallback(() => {
    setDebugMode((prev) => {
      const next = !prev
      if (next) {
        setDebugOpen(true)
      }
      return next
    })
  }, [])

  const hasAiFacts = Boolean(aiFacts)

  // Continuous per-round timer (does not reset across phases)
  useEffect(() => {
    if (screen !== 'playing') return undefined
    if (phase === 5 && isAiFactsLoading && !hasAiFacts) return undefined

    const intervalId = window.setInterval(() => {
      setRoundElapsedSec((prev) => Math.round((prev + 0.1) * 10) / 10)
    }, 100)

    return () => window.clearInterval(intervalId)
  }, [screen, phase, currentGame?.id, isAiFactsLoading, hasAiFacts])

  const ensureAiFactsForGame = useCallback((game) => {
    if (!game) return
    if (aiFactsCacheRef.current.has(game.id)) {
      const cached = aiFactsCacheRef.current.get(game.id)
      if (Array.isArray(cached)) {
        setAiFacts(cached)
        setIsAiFactsLoading(false)
      }
      return
    }

    setIsAiFactsLoading(true)
    const promise = fetchPhase5GameFacts(game).then((facts) => {
      aiFactsCacheRef.current.set(game.id, facts)
      setCurrentGame((active) => {
        if (active && active.id === game.id) {
          setAiFacts(facts)
          setIsAiFactsLoading(false)
        }
        return active
      })
      return facts
    })
    aiFactsCacheRef.current.set(game.id, promise)
  }, [])

  const queueNextGamePrefetch = useCallback((activeDiff, currentCatalog) => {
    const combinedExcluded = new Set([
      ...getLockedGameIds(),
      ...usedIdsRef.current,
    ])
    prefetchedNextGameRef.current = fetchValidRandomGame({
      difficulty: activeDiff,
      excludedIds: combinedExcluded,
      gpuCatalog: currentCatalog,
    })
      .then((game) => {
        usedIdsRef.current.add(game.id)
        return game
      })
      .catch(() => null)
  }, [])

  const mountGameForRound = useCallback(
    (game, activeDiff, currentCatalog) => {
      usedIdsRef.current.add(game.id)
      setCurrentGame(game)
      setPhase(1)
      setRoundElapsedSec(0)
      setGuessedGpuIds(new Set())
      setFieldStatus(INITIAL_FIELD_STATUS)
      setLastSubmittedGuess(null)
      snarkReqIdRef.current += 1
      setSnarkText('')
      setIsSnarkLoading(false)
      setAiFacts(null)

      setRamBounds(INITIAL_RAM_BOUNDS)
      setDiskBounds(INITIAL_DISK_BOUNDS)
      setMemoryGb(8)
      setStorageGb(40)

      setScreen('playing')
      ensureAiFactsForGame(game)
      queueNextGamePrefetch(activeDiff, currentCatalog)
    },
    [ensureAiFactsForGame, queueNextGamePrefetch]
  )

  const handleStartQueue = async () => {
    if (gpuCatalog.length === 0) return

    const freshLocked = getLockedGameIds()
    setLockedIds(freshLocked)
    usedIdsRef.current = new Set()
    prefetchedNextGameRef.current = null
    aiFactsCacheRef.current.clear()

    setRoundIndex(1)
    setTotalScore(0)
    setStreakPhases([])
    setHistory([])
    setAverageOutcome(null)
    setLastRoundResult(null)
    setLastSubmittedGuess(null)
    setErrorMessage('')
    setScreen('loading_game')

    try {
      const firstGame = await fetchValidRandomGame({
        difficulty,
        excludedIds: freshLocked,
        gpuCatalog,
      })
      mountGameForRound(firstGame, difficulty, gpuCatalog)
    } catch (err) {
      setErrorMessage(err?.message || 'Unable to load PC game queue.')
      setScreen('error')
    }
  }

  const handleSelectGpu = (gpu) => {
    if (fieldStatus.gpu === 'correct') return
    setSelectedGpu(gpu)
  }

  const handleChangeMemory = (val) => {
    if (fieldStatus.memory === 'correct') return
    const parsed = Number(val)
    const safeVal = Number.isNaN(parsed) ? ramBounds.min : Math.round(parsed)
    setMemoryGb(Math.min(ramBounds.max, Math.max(ramBounds.min, safeVal)))
  }

  const handleChangeStorage = (val) => {
    if (fieldStatus.storage === 'correct') return
    const parsed = Number(val)
    const safeVal = Number.isNaN(parsed) ? diskBounds.min : Math.round(parsed)
    setStorageGb(Math.min(diskBounds.max, Math.max(diskBounds.min, safeVal)))
  }

  const handleSubmitGuess = (ramOverride, diskOverride) => {
    if (!currentGame || !selectedGpu) return

    const effectiveRam =
      fieldStatus.memory === 'correct'
        ? memoryGb
        : Math.min(
            ramBounds.max,
            Math.max(
              ramBounds.min,
              Math.round(
                typeof ramOverride === 'number' && !Number.isNaN(ramOverride)
                  ? ramOverride
                  : memoryGb
              )
            )
          )

    const effectiveDisk =
      fieldStatus.storage === 'correct'
        ? storageGb
        : Math.min(
            diskBounds.max,
            Math.max(
              diskBounds.min,
              Math.round(
                typeof diskOverride === 'number' && !Number.isNaN(diskOverride)
                  ? diskOverride
                  : storageGb
              )
            )
          )

    if (effectiveRam !== memoryGb) setMemoryGb(effectiveRam)
    if (effectiveDisk !== storageGb) setStorageGb(effectiveDisk)

    setLastSubmittedGuess({
      guessGpu: selectedGpu,
      guessMemGb: effectiveRam,
      guessStorageGb: effectiveDisk,
      phase,
      roundTimeSeconds: roundElapsedSec,
      peekedPhaseAfterGuess: null,
    })

    // Mark the guessed GPU as tried so it grays out in the dropdown list,
    // and track brand preference for border trace tinting.
    if (fieldStatus.gpu !== 'correct') {
      setGuessedGpuIds((prev) => {
        const next = new Set(prev)
        next.add(selectedGpu.id)
        return next
      })
      const updatedDominant = recordGpuBrandPick(selectedGpu.manufacturer)
      setDominantBrand(updatedDominant)
    }

    const evalResult = evaluateGuessAccuracy({
      guessGpu: selectedGpu,
      guessMemGb: effectiveRam,
      guessStorageGb: effectiveDisk,
      targetSpecs: currentGame.specs,
    })

    const nextFieldStatus = {
      gpu:
        fieldStatus.gpu === 'correct'
          ? 'correct'
          : evalResult.gpuMatch
            ? 'correct'
            : 'wrong',
      memory:
        fieldStatus.memory === 'correct'
          ? 'correct'
          : evalResult.memMatch
            ? 'correct'
            : 'wrong',
      storage:
        fieldStatus.storage === 'correct'
          ? 'correct'
          : evalResult.storageMatch
            ? 'correct'
            : 'wrong',
    }
    setFieldStatus(nextFieldStatus)

    const allThreeCorrect =
      nextFieldStatus.gpu === 'correct' &&
      nextFieldStatus.memory === 'correct' &&
      nextFieldStatus.storage === 'correct'

    if (allThreeCorrect || phase >= 6) {
      snarkReqIdRef.current += 1
      setIsSnarkLoading(false)
      const breakdown = calculateFinalRoundScore({
        guessGpu: selectedGpu,
        guessMemGb: effectiveRam,
        guessStorageGb: effectiveDisk,
        targetSpecs: currentGame.specs,
        finalPhase: phase,
        roundTimeSeconds: roundElapsedSec,
        isCorrect: allThreeCorrect,
        priorStreakPhases: streakPhases,
      })

      const masteredP1P2 = allThreeCorrect && (phase === 1 || phase === 2)
      if (masteredP1P2) {
        const updatedLocked = saveLockedGame({
          id: currentGame.id,
          name: currentGame.name,
          poster: currentGame.poster,
        })
        setLockedIds(updatedLocked)
      }

      const nextTotal = totalScore + breakdown.roundScore
      setTotalScore(nextTotal)
      setStreakPhases(breakdown.updatedStreakPhases)
      setHistory((prev) => [
        ...prev,
        {
          gameId: currentGame.id,
          gameName: currentGame.name,
          isCorrect: allThreeCorrect,
          skipped: false,
          finalPhase: phase,
          score: breakdown.roundScore,
        },
      ])

      setLastRoundResult({
        isCorrect: allThreeCorrect,
        skipped: false,
        finalPhase: phase,
        masteredP1P2,
        guessGpu: selectedGpu,
        guessMemGb: effectiveRam,
        guessStorageGb: effectiveDisk,
        breakdown,
      })

      setScreen('round_result')
      return
    }

    // Narrow valid RAM range if RAM guess was wrong
    if (nextFieldStatus.memory === 'wrong') {
      const targetRam = currentGame.specs.memoryGb
      const nextRamMin =
        effectiveRam < targetRam
          ? Math.max(ramBounds.min, effectiveRam + 1)
          : ramBounds.min
      const nextRamMax =
        effectiveRam > targetRam
          ? Math.min(ramBounds.max, effectiveRam - 1)
          : ramBounds.max
      const clampedNextMin = Math.min(nextRamMin, nextRamMax)
      const clampedNextMax = Math.max(nextRamMin, nextRamMax)
      setRamBounds({ min: clampedNextMin, max: clampedNextMax })
      setMemoryGb(
        Math.min(clampedNextMax, Math.max(clampedNextMin, effectiveRam))
      )
    }

    // Narrow valid DISK range if DISK guess was wrong
    if (nextFieldStatus.storage === 'wrong') {
      const targetDisk = currentGame.specs.storageGb
      const nextDiskMin =
        effectiveDisk < targetDisk
          ? Math.max(diskBounds.min, effectiveDisk + 1)
          : diskBounds.min
      const nextDiskMax =
        effectiveDisk > targetDisk
          ? Math.min(diskBounds.max, effectiveDisk - 1)
          : diskBounds.max
      const clampedNextMin = Math.min(nextDiskMin, nextDiskMax)
      const clampedNextMax = Math.max(nextDiskMin, nextDiskMax)
      setDiskBounds({ min: clampedNextMin, max: clampedNextMax })
      setStorageGb(
        Math.min(clampedNextMax, Math.max(clampedNextMin, effectiveDisk))
      )
    }

    const failedPhase = phase
    setPhase(phase + 1)

    snarkReqIdRef.current += 1
    const requestId = snarkReqIdRef.current
    setIsSnarkLoading(true)
    fetchWrongGuessSnark({
      gameName: currentGame.name,
      guessedGpu: selectedGpu.shortModel,
      guessedRam: effectiveRam,
      guessedStorage: effectiveDisk,
      phase: failedPhase,
    }).then((snark) => {
      if (snarkReqIdRef.current !== requestId) return
      setSnarkText(snark)
      setIsSnarkLoading(false)
    })
  }

  const handleJumpToPhase = (targetPhase) => {
    const target = Number(targetPhase)
    if (!target || target <= phase || target > 6) return
    snarkReqIdRef.current += 1
    setIsSnarkLoading(false)
    setSnarkText('')
    setPhase(target)
    setLastSubmittedGuess((prev) =>
      prev ? { ...prev, peekedPhaseAfterGuess: target } : null
    )
  }

  const handleSkipPhase = () => {
    handleJumpToPhase(phase + 1)
  }

  const handleSkipRound = () => {
    if (!currentGame) return
    snarkReqIdRef.current += 1
    setIsSnarkLoading(false)
    setSnarkText('')

    if (lastSubmittedGuess) {
      const scoredPhase =
        lastSubmittedGuess.peekedPhaseAfterGuess || lastSubmittedGuess.phase
      const scoredTime = lastSubmittedGuess.peekedPhaseAfterGuess
        ? roundElapsedSec
        : lastSubmittedGuess.roundTimeSeconds

      const breakdown = calculateFinalRoundScore({
        guessGpu: lastSubmittedGuess.guessGpu,
        guessMemGb: lastSubmittedGuess.guessMemGb,
        guessStorageGb: lastSubmittedGuess.guessStorageGb,
        targetSpecs: currentGame.specs,
        finalPhase: scoredPhase,
        roundTimeSeconds: scoredTime,
        isCorrect: false,
        priorStreakPhases: streakPhases,
      })

      const nextTotal = totalScore + breakdown.roundScore
      setTotalScore(nextTotal)
      setStreakPhases(breakdown.updatedStreakPhases)
      setHistory((prev) => [
        ...prev,
        {
          gameId: currentGame.id,
          gameName: currentGame.name,
          isCorrect: false,
          skipped: true,
          hasPriorGuess: true,
          finalPhase: scoredPhase,
          score: breakdown.roundScore,
        },
      ])

      setLastRoundResult({
        isCorrect: false,
        skipped: true,
        hasPriorGuess: true,
        finalPhase: scoredPhase,
        masteredP1P2: false,
        guessGpu: lastSubmittedGuess.guessGpu,
        guessMemGb: lastSubmittedGuess.guessMemGb,
        guessStorageGb: lastSubmittedGuess.guessStorageGb,
        breakdown,
      })

      setScreen('round_result')
      return
    }

    const totalTimeSeconds = Math.max(0, Math.round(roundElapsedSec * 10) / 10)

    setStreakPhases([])
    setHistory((prev) => [
      ...prev,
      {
        gameId: currentGame.id,
        gameName: currentGame.name,
        isCorrect: false,
        skipped: true,
        hasPriorGuess: false,
        finalPhase: phase,
        score: 0,
      },
    ])

    setLastRoundResult({
      isCorrect: false,
      skipped: true,
      hasPriorGuess: false,
      finalPhase: phase,
      masteredP1P2: false,
      guessGpu: selectedGpu,
      guessMemGb: memoryGb,
      guessStorageGb: storageGb,
      breakdown: {
        roundScore: 0,
        accuracyPoints: 0,
        gpuPoints: 0,
        memPoints: 0,
        storagePoints: 0,
        phaseDeduction: 0,
        timeDeduction: 0,
        totalTimeSeconds,
        streakBonus: 0,
        streakBonusPhase: null,
        closestGpu: currentGame.specs.primaryGpu,
      },
    })

    setScreen('round_result')
  }

  const handleNextRound = async () => {
    if (gameLength !== 'Infinite' && roundIndex >= Number(gameLength)) {
      const outcome = recordCompletedSessionScore(
        gameLength,
        difficulty,
        totalScore
      )
      setAverageOutcome(outcome)
      setScreen('summary')
      return
    }

    const nextRoundNum = roundIndex + 1
    setRoundIndex(nextRoundNum)
    setScreen('loading_game')

    try {
      let nextGame = null
      if (prefetchedNextGameRef.current) {
        nextGame = await prefetchedNextGameRef.current
        prefetchedNextGameRef.current = null
      }
      if (!nextGame) {
        const combinedExcluded = new Set([
          ...getLockedGameIds(),
          ...usedIdsRef.current,
        ])
        nextGame = await fetchValidRandomGame({
          difficulty,
          excludedIds: combinedExcluded,
          gpuCatalog,
        })
      }
      mountGameForRound(nextGame, difficulty, gpuCatalog)
    } catch (err) {
      setErrorMessage(err?.message || 'Failed to fetch next game.')
      setScreen('error')
    }
  }

  const handleExitQueue = () => {
    if (gameLength === 'Infinite' && history.length > 0) {
      setAverageOutcome({
        saved: false,
        improved: false,
        isFirstRun: false,
        previousAverage: null,
        newAverage: null,
        settingKey: null,
      })
      setScreen('summary')
      return
    }
    setLockedIds(getLockedGameIds())
    setScreen('setup')
  }

  const retryBtnRef = useDomClick(() => {
    setScreen('setup')
  })

  let traceModifier = 'panel-perimeter-svg--mixed'
  if (dominantBrand === 'NVIDIA') traceModifier = 'panel-perimeter-svg--nvidia'
  else if (dominantBrand === 'AMD') traceModifier = 'panel-perimeter-svg--amd'
  else if (dominantBrand === 'Intel') traceModifier = 'panel-perimeter-svg--intel'

  return (
    <div className="app-viewport">
      {debugMode && (
        <DebugSidebar
          isOpen={debugOpen}
          onToggle={() => setDebugOpen((prev) => !prev)}
          currentGame={currentGame}
          isPlaying={screen === 'playing' || screen === 'round_result'}
        />
      )}

      {consoleOpen && (
        <DevConsoleOverlay
          onClose={() => setConsoleOpen(false)}
          onToggleCheats={handleToggleCheats}
        />
      )}

      <main className="queue-shell">
        {screen === 'playing' && currentGame && (
          <svg
            key={`perimeter-round-${roundIndex}-${currentGame.id}`}
            className={`panel-perimeter-svg ${traceModifier}`}
            aria-hidden="true"
          >
            <rect
              className="panel-perimeter-trace"
              x="0"
              y="0"
              width="100%"
              height="100%"
              pathLength="100"
            />
          </svg>
        )}

        {screen === 'setup' && (
          <PreGameSetup
            gameLength={gameLength}
            difficulty={difficulty}
            onChangeLength={setGameLength}
            onChangeDifficulty={setDifficulty}
            onStartQueue={handleStartQueue}
            lockedCount={lockedIds.size}
            gpuCount={gpuCatalog.length}
            isBooting={isBooting}
          />
        )}

        {screen === 'loading_game' && (
          <div className="loading-rack" role="status">
            <span className="ms-icon loading-icon" aria-hidden="true">
              radar
            </span>
            <h1 className="loading-title">LOADING</h1>
          </div>
        )}

        {screen === 'error' && (
          <div className="loading-rack" role="alert">
            <span className="ms-icon loading-icon" aria-hidden="true">
              warning
            </span>
            <h1 className="loading-title">ERROR</h1>
            <p className="loading-sub">{errorMessage}</p>
            <button type="button" ref={retryBtnRef} className="primary-action-btn">
              BACK
            </button>
          </div>
        )}

        {screen === 'playing' && currentGame && (
          <div className="active-game-stack">
            <DiscoveryStage
              game={currentGame}
              phase={phase}
              roundElapsedSec={roundElapsedSec}
              roundIndex={roundIndex}
              gameLength={gameLength}
              totalScore={totalScore}
              streakCount={streakPhases.length}
              aiFacts={aiFacts}
              isAiFactsLoading={isAiFactsLoading}
              onJumpToPhase={handleJumpToPhase}
              onExitQueue={handleExitQueue}
            />

            <HardwareControls
              gpuCatalog={gpuCatalog}
              selectedGpu={selectedGpu}
              guessedGpuIds={guessedGpuIds}
              onSelectGpu={handleSelectGpu}
              memoryGb={memoryGb}
              ramBounds={ramBounds}
              onChangeMemory={handleChangeMemory}
              storageGb={storageGb}
              diskBounds={diskBounds}
              onChangeStorage={handleChangeStorage}
              fieldStatus={fieldStatus}
              phase={phase}
              onSubmitGuess={handleSubmitGuess}
              onSkipPhase={handleSkipPhase}
              onSkipRound={handleSkipRound}
              snarkText={snarkText}
              isSnarkLoading={isSnarkLoading}
              disabled={false}
            />
          </div>
        )}

        {screen === 'round_result' && currentGame && lastRoundResult && (
          <RoundScorePanel
            game={currentGame}
            result={lastRoundResult}
            totalScore={totalScore}
            roundIndex={roundIndex}
            gameLength={gameLength}
            onNextRound={handleNextRound}
          />
        )}

        {screen === 'summary' && (
          <SessionSummary
            gameLength={gameLength}
            difficulty={difficulty}
            totalScore={totalScore}
            history={history}
            averageOutcome={averageOutcome}
            onReturnToSetup={() => {
              setLockedIds(getLockedGameIds())
              setScreen('setup')
            }}
          />
        )}
      </main>
    </div>
  )
}
