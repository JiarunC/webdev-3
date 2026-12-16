import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import './App.css'
import AchievementToastStack from './components/AchievementToastStack.jsx'
import DebugSidebar from './components/DebugSidebar.jsx'
import DevConsoleOverlay from './components/DevConsoleOverlay.jsx'
import DiscoveryStage from './components/DiscoveryStage.jsx'
import HardwareControls from './components/HardwareControls.jsx'
import PreGameSetup from './components/PreGameSetup.jsx'
import RoundScorePanel from './components/RoundScorePanel.jsx'
import SessionSummary from './components/SessionSummary.jsx'
import SnowCanvas from './components/SnowCanvas.jsx'
import { ACHIEVEMENTS, ACHIEVEMENT_BY_ID } from './data/achievements.js'
import { loadGpuCatalog } from './data/gpuService.js'
import { useDomClick } from './hooks/useDomClick.js'
import { fetchPhase5GameFacts, fetchWrongGuessSnark } from './services/aiService.js'
import {
  fetchValidRandomGame,
  getPageRangeForDifficulty,
  hasSpecsForTier,
  preloadGameMediaAssets,
  resolveGameForSpecTier,
} from './services/rawgService.js'
import {
  clearAllStorage,
  getDominantGpuBrand,
  getLockedGameIds,
  getSavedTheme,
  getThemePulseSeen,
  getUnlockedAchievementIds,
  prefillAllStorageForTesting,
  recordCompletedSessionScore,
  recordGpuBrandPick,
  saveActiveTheme,
  saveLockedGame,
  saveThemePulseSeen,
  saveUnlockedAchievementIds,
  setGpuBrandAffinity,
} from './services/storageService.js'
import {
  calculateFinalRoundScore,
  evaluateGuessAccuracy,
  isExactComputerBinarySearch,
} from './utils/scoring.js'

const INITIAL_FIELD_STATUS = {
  gpu: 'idle',
  memory: 'idle',
  storage: 'idle',
}

const INITIAL_RAM_BOUNDS = { min: 1, max: 64 }
const INITIAL_DISK_BOUNDS = { min: 1, max: 250 }
const PRELOAD_BUFFER_TARGET = 3
const CONSOLE_HISTORY_LIMIT = 10

function isGameMatchingConfig(game, activeDiff, activeSpecTier) {
  if (!game) return false
  if (!hasSpecsForTier(game, activeSpecTier)) return false
  if (typeof game.sourcePage !== 'number') return true
  const { minPage, maxPage } = getPageRangeForDifficulty(activeDiff)
  return game.sourcePage >= minPage && game.sourcePage <= maxPage
}

export default function App() {
  const [gpuCatalog, setGpuCatalog] = useState([])
  const [isBooting, setIsBooting] = useState(true)
  const [lockVersion, setLockVersion] = useState(0)
  const [dominantBrand, setDominantBrand] = useState(() => getDominantGpuBrand())

  const [gameLength, setGameLength] = useState(5)
  const [difficulty, setDifficulty] = useState('Casual')
  const [specTier, setSpecTier] = useState('MIN')

  const lockedIds = useMemo(
    () => {
      void lockVersion
      return getLockedGameIds(specTier)
    },
    [specTier, lockVersion]
  )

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
  const [consoleHistory, setConsoleHistory] = useState([])

  const [selectedGpu, setSelectedGpu] = useState(null)
  const [disabledGpuIds, setDisabledGpuIds] = useState(() => new Set())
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
  const [binaryLabelsActive, setBinaryLabelsActive] = useState(false)
  const [unlockedAchievements, setUnlockedAchievements] = useState(() =>
    getUnlockedAchievementIds()
  )
  const [themePref, setThemePref] = useState(() => getSavedTheme())
  const [themePulseSeen, setThemePulseSeen] = useState(() =>
    getThemePulseSeen()
  )
  const [achievementToasts, setAchievementToasts] = useState([])

  const usedIdsRef = useRef(new Set())
  const preloadQueueRef = useRef([])
  const inFlightPreloadRef = useRef(null)
  const targetDiffRef = useRef(difficulty)
  const targetSpecTierRef = useRef(specTier)
  const aiFactsCacheRef = useRef(new Map())
  const snarkReqIdRef = useRef(0)
  const ramGuessHistoryRef = useRef([])
  const diskGuessHistoryRef = useRef([])
  const pendingNextRoundBinaryRef = useRef(false)
  const unlockedAchievementsRef = useRef(unlockedAchievements)
  const toastSeqRef = useRef(0)
  const noGuessSkipStreakRef = useRef(0)
  const queueShellRef = useRef(null)

  const unlockAchievements = useCallback((candidateIds) => {
    const ids = Array.isArray(candidateIds) ? candidateIds : [candidateIds]
    const currentSet = unlockedAchievementsRef.current
    const newlyUnlocked = []

    for (const id of ids) {
      if (
        typeof id === 'string' &&
        ACHIEVEMENT_BY_ID.has(id) &&
        !currentSet.has(id) &&
        !newlyUnlocked.some((item) => item.id === id)
      ) {
        newlyUnlocked.push(ACHIEVEMENT_BY_ID.get(id))
      }
    }

    if (newlyUnlocked.length === 0) return

    const nextSet = saveUnlockedAchievementIds([
      ...currentSet,
      ...newlyUnlocked.map((item) => item.id),
    ])
    unlockedAchievementsRef.current = nextSet
    setUnlockedAchievements(nextSet)

    const nextToasts = newlyUnlocked.map((item) => {
      toastSeqRef.current += 1
      return {
        toastId: `ach-toast-${toastSeqRef.current}-${item.id}`,
        id: item.id,
        title: item.title,
        description: item.description,
        icon: item.icon,
      }
    })
    setAchievementToasts((prev) => [...prev, ...nextToasts])
  }, [])

  const handleDismissToast = useCallback((toastId) => {
    setAchievementToasts((prev) => prev.filter((t) => t.toastId !== toastId))
  }, [])

  const effectiveTheme =
    themePref === 'snow' && unlockedAchievements.size >= 10
      ? 'snow'
      : themePref === 'christmas' && unlockedAchievements.size >= 5
        ? 'christmas'
        : 'default'

  useEffect(() => {
    if (effectiveTheme === 'default') {
      document.documentElement.removeAttribute('data-theme')
    } else {
      document.documentElement.setAttribute('data-theme', effectiveTheme)
    }

    const iconFile =
      effectiveTheme === 'snow'
        ? 'fan_snowy.png'
        : effectiveTheme === 'christmas'
          ? 'fan_mas.png'
          : 'fan.png'
    const baseUrl = import.meta.env.BASE_URL || './'
    const normalizedBase = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`
    const nextHref = `${normalizedBase}${iconFile}`

    let iconLink = document.querySelector("link[rel~='icon']")
    if (!iconLink) {
      iconLink = document.createElement('link')
      iconLink.rel = 'icon'
      iconLink.type = 'image/png'
      document.head.appendChild(iconLink)
    }
    if (iconLink.getAttribute('href') !== nextHref) {
      iconLink.type = 'image/png'
      iconLink.setAttribute('href', nextHref)
    }
  }, [effectiveTheme])

  const handleChangeTheme = useCallback((nextTheme) => {
    const count = unlockedAchievementsRef.current.size
    if (nextTheme === 'snow' && count >= 10) {
      setThemePref(saveActiveTheme('snow'))
      setThemePulseSeen((prev) =>
        saveThemePulseSeen({
          button: [...prev.button, 'snow'],
          tab: [...prev.tab, 'snow'],
          theme: [...prev.theme, 'snow'],
        })
      )
    } else if (nextTheme === 'christmas' && count >= 5) {
      setThemePref(saveActiveTheme('christmas'))
      setThemePulseSeen((prev) =>
        saveThemePulseSeen({
          button: [...prev.button, 'christmas'],
          tab: [...prev.tab, 'christmas'],
          theme: [...prev.theme, 'christmas'],
        })
      )
    } else {
      setThemePref(saveActiveTheme('default'))
    }
  }, [])

  const handleAcknowledgeAchievementButton = useCallback(() => {
    const count = unlockedAchievementsRef.current.size
    const unlockedMilestones = []
    if (count >= 5) unlockedMilestones.push('christmas')
    if (count >= 10) unlockedMilestones.push('snow')
    if (unlockedMilestones.length === 0) return

    setThemePulseSeen((prev) =>
      saveThemePulseSeen({
        ...prev,
        button: [...prev.button, ...unlockedMilestones],
      })
    )
  }, [])

  const handleAcknowledgeThemesTab = useCallback(() => {
    const count = unlockedAchievementsRef.current.size
    const unlockedMilestones = []
    if (count >= 5) unlockedMilestones.push('christmas')
    if (count >= 10) unlockedMilestones.push('snow')
    if (unlockedMilestones.length === 0) return

    setThemePulseSeen((prev) =>
      saveThemePulseSeen({
        ...prev,
        button: [...prev.button, ...unlockedMilestones],
        tab: [...prev.tab, ...unlockedMilestones],
      })
    )
  }, [])

  useEffect(() => {
    targetDiffRef.current = difficulty
    targetSpecTierRef.current = specTier
  }, [difficulty, specTier])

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

  const handlePrefillStorage = useCallback(() => {
    prefillAllStorageForTesting()
    setLockVersion((v) => v + 1)
    const lockedNow = getLockedGameIds(targetSpecTierRef.current)
    preloadQueueRef.current = preloadQueueRef.current.filter(
      (g) => g && !lockedNow.has(g.id)
    )
    unlockAchievements(['know_it_by_heart'])
  }, [unlockAchievements])

  const handleSetAffinity = useCallback((colorCode) => {
    setGpuBrandAffinity(colorCode)
  }, [])

  const handleRecordConsoleCommand = useCallback((rawCommand) => {
    setConsoleHistory((prev) => {
      if (prev[prev.length - 1] === rawCommand) return prev
      return [...prev, rawCommand].slice(-CONSOLE_HISTORY_LIMIT)
    })
  }, [])

  const handleClearStorage = useCallback(() => {
    clearAllStorage()
    const emptySet = new Set()
    unlockedAchievementsRef.current = emptySet
    setUnlockedAchievements(emptySet)
    setThemePref(null)
    setThemePulseSeen({ button: [], tab: [], theme: [] })
    setAchievementToasts([])
    setDominantBrand(null)
    setAverageOutcome(null)
    setLockVersion((v) => v + 1)
  }, [])

  const handleAchieveCommand = useCallback(
    (targetCount) => {
      if (targetCount === 0) {
        const cleared = saveUnlockedAchievementIds([])
        unlockedAchievementsRef.current = cleared
        setUnlockedAchievements(cleared)
        setThemePref(saveActiveTheme('default'))
        setThemePulseSeen(
          saveThemePulseSeen({ button: [], tab: [], theme: [] })
        )
        setAchievementToasts([])
        return
      }
      const sliceIds = ACHIEVEMENTS.slice(0, targetCount).map((a) => a.id)
      unlockAchievements(sliceIds)
    },
    [unlockAchievements]
  )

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

  const warmAiFactsInCache = useCallback((game) => {
    if (!game || aiFactsCacheRef.current.has(game.id)) return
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

  const ensureAiFactsForGame = useCallback(
    (game) => {
      if (!game) return
      if (aiFactsCacheRef.current.has(game.id)) {
        const cached = aiFactsCacheRef.current.get(game.id)
        if (Array.isArray(cached)) {
          setAiFacts(cached)
          setIsAiFactsLoading(false)
        } else {
          setIsAiFactsLoading(true)
        }
        return
      }
      setIsAiFactsLoading(true)
      warmAiFactsInCache(game)
    },
    [warmAiFactsInCache]
  )

  const pumpPreloadQueue = useCallback(
    function pump(activeDiff, activeTier, currentCatalog, retryCount = 0) {
      if (!Array.isArray(currentCatalog) || currentCatalog.length === 0) return

      const lockedNow = getLockedGameIds(activeTier)
      preloadQueueRef.current = preloadQueueRef.current
        .filter(
          (g) =>
            g &&
            !lockedNow.has(g.id) &&
            !usedIdsRef.current.has(g.id) &&
            isGameMatchingConfig(g, activeDiff, activeTier)
        )
        .map((g) => resolveGameForSpecTier(g, activeTier))
        .filter(Boolean)

      if (preloadQueueRef.current.length >= PRELOAD_BUFFER_TARGET) return

      // Only wait if an identical (difficulty + specTier) fetch is already in flight;
      // if the user toggled MIN <-> REC or changed difficulty, start filling the new buffer immediately.
      if (
        inFlightPreloadRef.current &&
        inFlightPreloadRef.current.difficulty === activeDiff &&
        inFlightPreloadRef.current.specTier === activeTier
      ) {
        return
      }

      const combinedExcluded = new Set([
        ...lockedNow,
        ...usedIdsRef.current,
        ...preloadQueueRef.current.map((g) => g.id),
      ])

      let fetchedOk = false
      const fetchPromise = fetchValidRandomGame({
        difficulty: activeDiff,
        specTier: activeTier,
        excludedIds: combinedExcluded,
        gpuCatalog: currentCatalog,
      })
        .then((game) => {
          if (!game) return null
          fetchedOk = true
          preloadGameMediaAssets(game)

          const desiredDiff = targetDiffRef.current
          const desiredTier = targetSpecTierRef.current
          const freshLocked = getLockedGameIds(desiredTier)
          const alreadyQueued = preloadQueueRef.current.some(
            (g) => g.id === game.id
          )
          if (
            !freshLocked.has(game.id) &&
            !usedIdsRef.current.has(game.id) &&
            !alreadyQueued &&
            preloadQueueRef.current.length < PRELOAD_BUFFER_TARGET &&
            isGameMatchingConfig(game, desiredDiff, desiredTier)
          ) {
            const resolved = resolveGameForSpecTier(game, desiredTier)
            if (resolved) {
              preloadQueueRef.current.push(resolved)
              if (preloadQueueRef.current.length === 1) {
                warmAiFactsInCache(resolved)
              }
            }
          }
          return game
        })
        .catch(() => null)
        .finally(() => {
          if (inFlightPreloadRef.current?.promise === fetchPromise) {
            inFlightPreloadRef.current = null
          }
          const desiredDiff = targetDiffRef.current
          const desiredTier = targetSpecTierRef.current
          const configChanged =
            desiredDiff !== activeDiff || desiredTier !== activeTier

          if (preloadQueueRef.current.length < PRELOAD_BUFFER_TARGET) {
            if (fetchedOk || configChanged) {
              pump(desiredDiff, desiredTier, currentCatalog, 0)
            } else if (retryCount < 2) {
              pump(desiredDiff, desiredTier, currentCatalog, retryCount + 1)
            }
          }
        })

      inFlightPreloadRef.current = {
        difficulty: activeDiff,
        specTier: activeTier,
        promise: fetchPromise,
      }
    },
    [warmAiFactsInCache]
  )

  // Start preloading games immediately while on the setup screen
  useEffect(() => {
    if (!isBooting && gpuCatalog.length > 0 && screen === 'setup') {
      pumpPreloadQueue(difficulty, specTier, gpuCatalog)
    }
  }, [isBooting, gpuCatalog, screen, difficulty, specTier, pumpPreloadQueue])

  const popNextPreloadedGame = useCallback((activeDiff, activeTier) => {
    const lockedNow = getLockedGameIds(activeTier)
    preloadQueueRef.current = preloadQueueRef.current.filter(
      (g) =>
        g &&
        !lockedNow.has(g.id) &&
        !usedIdsRef.current.has(g.id) &&
        isGameMatchingConfig(g, activeDiff, activeTier)
    )
    const nextRaw = preloadQueueRef.current.shift() || null
    return nextRaw ? resolveGameForSpecTier(nextRaw, activeTier) : null
  }, [])

  const awaitOrFetchNextGame = useCallback(
    async (activeDiff, activeTier, currentCatalog) => {
      const ready = popNextPreloadedGame(activeDiff, activeTier)
      if (ready) return ready

      if (inFlightPreloadRef.current) {
        const candidate = await inFlightPreloadRef.current.promise
        const fromQueue = popNextPreloadedGame(activeDiff, activeTier)
        if (fromQueue) return fromQueue
        if (
          candidate &&
          !getLockedGameIds(activeTier).has(candidate.id) &&
          !usedIdsRef.current.has(candidate.id) &&
          isGameMatchingConfig(candidate, activeDiff, activeTier)
        ) {
          const resolved = resolveGameForSpecTier(candidate, activeTier)
          if (resolved) return resolved
        }
      }

      const combinedExcluded = new Set([
        ...getLockedGameIds(activeTier),
        ...usedIdsRef.current,
        ...preloadQueueRef.current.map((g) => g.id),
      ])
      return fetchValidRandomGame({
        difficulty: activeDiff,
        specTier: activeTier,
        excludedIds: combinedExcluded,
        gpuCatalog: currentCatalog,
      })
    },
    [popNextPreloadedGame]
  )

  const mountGameForRound = useCallback(
    (game, activeDiff, activeTier, currentCatalog) => {
      const resolvedGame = resolveGameForSpecTier(game, activeTier) || game
      usedIdsRef.current.add(resolvedGame.id)
      preloadQueueRef.current = preloadQueueRef.current.filter(
        (g) => g.id !== resolvedGame.id
      )
      setCurrentGame(resolvedGame)
      setPhase(1)
      setRoundElapsedSec(0)
      setDisabledGpuIds(new Set())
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

      ramGuessHistoryRef.current = []
      diskGuessHistoryRef.current = []
      const canUseBinaryEasterEgg =
        activeDiff === 'Casual' || activeDiff === 'Normal'
      setBinaryLabelsActive(
        canUseBinaryEasterEgg && pendingNextRoundBinaryRef.current
      )
      pendingNextRoundBinaryRef.current = false

      const activeBrand = getDominantGpuBrand()
      setDominantBrand(activeBrand)
      if (
        activeBrand === 'NVIDIA' ||
        activeBrand === 'AMD' ||
        activeBrand === 'Intel'
      ) {
        unlockAchievements(['rgb_border'])
      }

      setScreen('playing')
      ensureAiFactsForGame(resolvedGame)
      if (preloadQueueRef.current[0]) {
        warmAiFactsInCache(preloadQueueRef.current[0])
      }
      pumpPreloadQueue(activeDiff, activeTier, currentCatalog)
    },
    [
      ensureAiFactsForGame,
      warmAiFactsInCache,
      pumpPreloadQueue,
      unlockAchievements,
    ]
  )

  const handleStartQueue = async () => {
    if (gpuCatalog.length === 0) return

    setLockVersion((v) => v + 1)
    usedIdsRef.current = new Set()

    setRoundIndex(1)
    setTotalScore(0)
    setStreakPhases([])
    setHistory([])
    setAverageOutcome(null)
    setLastRoundResult(null)
    setLastSubmittedGuess(null)
    setErrorMessage('')
    pendingNextRoundBinaryRef.current = false
    setBinaryLabelsActive(false)

    const immediateFirst = popNextPreloadedGame(difficulty, specTier)
    if (immediateFirst) {
      mountGameForRound(immediateFirst, difficulty, specTier, gpuCatalog)
      return
    }

    setScreen('loading_game')
    try {
      const firstGame = await awaitOrFetchNextGame(
        difficulty,
        specTier,
        gpuCatalog
      )
      mountGameForRound(firstGame, difficulty, specTier, gpuCatalog)
    } catch (err) {
      setErrorMessage(err?.message || 'Unable to load PC game queue.')
      setScreen('error')
    }
  }

  const handleSelectGpu = (gpu) => {
    if (fieldStatus.gpu === 'correct') return
    if (difficulty !== 'Hard' && disabledGpuIds.has(gpu?.id)) return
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

    const submittedGpu = selectedGpu
    noGuessSkipStreakRef.current = 0
    const pendingUnlocks = ['first_guess']

    const maxCatalogPerf = gpuCatalog.reduce(
      (max, g) => Math.max(max, g.relativePerformance),
      0
    )
    const isHighestGpu =
      submittedGpu.id === gpuCatalog[0]?.id ||
      (maxCatalogPerf > 0 && submittedGpu.relativePerformance >= maxCatalogPerf)
    if (
      isHighestGpu &&
      effectiveRam === INITIAL_RAM_BOUNDS.max &&
      effectiveDisk === INITIAL_DISK_BOUNDS.max
    ) {
      pendingUnlocks.push('i_wish')
    }

    setLastSubmittedGuess({
      guessGpu: submittedGpu,
      guessMemGb: effectiveRam,
      guessStorageGb: effectiveDisk,
      phase,
      roundTimeSeconds: roundElapsedSec,
      peekedPhaseAfterGuess: null,
    })

    // Track brand preference for chassis border trace tinting.
    if (fieldStatus.gpu !== 'correct') {
      const updatedDominant = recordGpuBrandPick(submittedGpu.manufacturer)
      setDominantBrand(updatedDominant)
    }

    const wasRamLocked = fieldStatus.memory === 'correct'
    const wasDiskLocked = fieldStatus.storage === 'correct'

    if (!wasRamLocked) {
      ramGuessHistoryRef.current = [...ramGuessHistoryRef.current, effectiveRam]
    }
    if (!wasDiskLocked) {
      diskGuessHistoryRef.current = [
        ...diskGuessHistoryRef.current,
        effectiveDisk,
      ]
    }

    const evalResult = evaluateGuessAccuracy({
      guessGpu: submittedGpu,
      guessMemGb: effectiveRam,
      guessStorageGb: effectiveDisk,
      targetSpecs: currentGame.specs,
    })

    const isBinaryEasterEggEligible =
      difficulty === 'Casual' || difficulty === 'Normal'

    if (
      isBinaryEasterEggEligible &&
      !wasRamLocked &&
      evalResult.memMatch &&
      isExactComputerBinarySearch(
        ramGuessHistoryRef.current,
        currentGame.specs.memoryGb,
        INITIAL_RAM_BOUNDS.max
      )
    ) {
      pendingNextRoundBinaryRef.current = true
      pendingUnlocks.push('cheap_binary')
    }

    if (
      isBinaryEasterEggEligible &&
      !wasDiskLocked &&
      evalResult.storageMatch &&
      isExactComputerBinarySearch(
        diskGuessHistoryRef.current,
        currentGame.specs.storageGb,
        INITIAL_DISK_BOUNDS.max
      )
    ) {
      pendingNextRoundBinaryRef.current = true
      pendingUnlocks.push('cheap_binary')
    }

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
      setSnarkText('')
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

      if (breakdown.streakBonus > 0) {
        pendingUnlocks.push('streak_bonus')
      }

      const masteredP1P2 = allThreeCorrect && (phase === 1 || phase === 2)
      if (masteredP1P2) {
        pendingUnlocks.push('know_it_by_heart')
        saveLockedGame(
          {
            id: currentGame.id,
            name: currentGame.name,
            poster: currentGame.poster,
          },
          specTier
        )
        setLockVersion((v) => v + 1)
      }

      unlockAchievements(pendingUnlocks)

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

    const isAssistMode = difficulty !== 'Hard'

    if (isAssistMode) {
      // Casual & Normal: gray out and disable all GPUs at and below/above the guessed GPU's performance
      if (nextFieldStatus.gpu === 'wrong') {
        const targetGpu = evalResult.closestGpu
        const guessPerf = submittedGpu.relativePerformance
        const targetPerf = targetGpu.relativePerformance
        const validTargetIds = new Set(
          (currentGame.specs.gpus || []).map((g) => g.id)
        )

        const updatedDisabled = new Set(disabledGpuIds)
        updatedDisabled.add(submittedGpu.id)

        for (const gpu of gpuCatalog) {
          if (validTargetIds.has(gpu.id)) continue
          if (guessPerf < targetPerf && gpu.relativePerformance <= guessPerf) {
            updatedDisabled.add(gpu.id)
          } else if (
            guessPerf > targetPerf &&
            gpu.relativePerformance >= guessPerf
          ) {
            updatedDisabled.add(gpu.id)
          }
        }

        setDisabledGpuIds(updatedDisabled)

        if (updatedDisabled.has(submittedGpu.id)) {
          const enabledSameBrand = gpuCatalog.filter(
            (g) =>
              g.manufacturer === submittedGpu.manufacturer &&
              !updatedDisabled.has(g.id)
          )
          const pool =
            enabledSameBrand.length > 0
              ? enabledSameBrand
              : gpuCatalog.filter((g) => !updatedDisabled.has(g.id))

          if (pool.length > 0) {
            let nearest = pool[0]
            let minDiff = Math.abs(nearest.relativePerformance - guessPerf)
            for (let i = 1; i < pool.length; i += 1) {
              const diff = Math.abs(pool[i].relativePerformance - guessPerf)
              if (diff < minDiff) {
                nearest = pool[i]
                minDiff = diff
              }
            }
            setSelectedGpu(nearest)
          }
        }
      }

      // Casual & Normal: narrow valid RAM range if RAM guess was wrong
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

      // Casual & Normal: narrow valid DISK range if DISK guess was wrong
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
    }

    unlockAchievements(pendingUnlocks)

    const failedPhase = phase
    setPhase(phase + 1)

    snarkReqIdRef.current += 1
    const requestId = snarkReqIdRef.current
    setSnarkText('')
    setIsSnarkLoading(true)
    fetchWrongGuessSnark({
      gameName: currentGame.name,
      specTier,
      guessedGpu: submittedGpu.shortModel,
      guessedRam: effectiveRam,
      guessedStorage: effectiveDisk,
      gpuCorrect: nextFieldStatus.gpu === 'correct',
      ramCorrect: nextFieldStatus.memory === 'correct',
      storageCorrect: nextFieldStatus.storage === 'correct',
      phase: failedPhase,
    }).then((snark) => {
      if (snarkReqIdRef.current !== requestId) return
      setSnarkText(snark)
      setIsSnarkLoading(false)
    })
  }

  const advanceToPhase = (targetPhase) => {
    const target = Number(targetPhase)
    if (!target || target <= phase || target > 6) return false
    snarkReqIdRef.current += 1
    setIsSnarkLoading(false)
    setSnarkText('')
    setPhase(target)
    setLastSubmittedGuess((prev) =>
      prev ? { ...prev, peekedPhaseAfterGuess: target } : null
    )
    return true
  }

  const handleJumpToPhase = (targetPhase) => {
    if (advanceToPhase(targetPhase)) {
      unlockAchievements(['progress_bar_skip'])
    }
  }

  const handleSkipPhase = () => {
    advanceToPhase(phase + 1)
  }

  const handleSkipRound = () => {
    if (!currentGame) return
    snarkReqIdRef.current += 1
    setIsSnarkLoading(false)
    setSnarkText('')

    if (lastSubmittedGuess) {
      noGuessSkipStreakRef.current = 0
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

    noGuessSkipStreakRef.current += 1
    if (noGuessSkipStreakRef.current >= 3) {
      unlockAchievements(['api_quota_skip'])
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
        specTier,
        totalScore
      )
      const endUnlocks = ['first_game']
      if (outcome.improved) {
        endUnlocks.push('most_improved')
      }
      unlockAchievements(endUnlocks)
      setAverageOutcome(outcome)
      setScreen('summary')
      return
    }

    const nextRoundNum = roundIndex + 1
    setRoundIndex(nextRoundNum)

    const immediateNext = popNextPreloadedGame(difficulty, specTier)
    if (immediateNext) {
      mountGameForRound(immediateNext, difficulty, specTier, gpuCatalog)
      return
    }

    setScreen('loading_game')
    try {
      const nextGame = await awaitOrFetchNextGame(
        difficulty,
        specTier,
        gpuCatalog
      )
      mountGameForRound(nextGame, difficulty, specTier, gpuCatalog)
    } catch (err) {
      setErrorMessage(err?.message || 'Failed to fetch next game.')
      setScreen('error')
    }
  }

  const handleExitQueue = () => {
    if (gameLength === 'Infinite' && history.length > 0) {
      unlockAchievements(['first_game'])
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
    setLockVersion((v) => v + 1)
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
          onPrefillStorage={handlePrefillStorage}
          onClearStorage={handleClearStorage}
          onAchieveCommand={handleAchieveCommand}
          onSetAffinity={handleSetAffinity}
          commandHistory={consoleHistory}
          onRecordCommand={handleRecordConsoleCommand}
        />
      )}

      <AchievementToastStack
        toasts={achievementToasts}
        onDismissToast={handleDismissToast}
      />

      {effectiveTheme === 'snow' && <SnowCanvas shellRef={queueShellRef} />}

      <main
        ref={queueShellRef}
        className={
          screen === 'loading_game'
            ? 'queue-shell queue-shell--loading'
            : 'queue-shell'
        }
      >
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
            specTier={specTier}
            onChangeLength={setGameLength}
            onChangeDifficulty={setDifficulty}
            onChangeSpecTier={setSpecTier}
            onStartQueue={handleStartQueue}
            lockedCount={lockedIds.size}
            unlockedAchievements={unlockedAchievements}
            activeTheme={effectiveTheme}
            onChangeTheme={handleChangeTheme}
            themePulseSeen={themePulseSeen}
            onAcknowledgeAchievementButton={handleAcknowledgeAchievementButton}
            onAcknowledgeThemesTab={handleAcknowledgeThemesTab}
            isBooting={isBooting}
          />
        )}

        {screen === 'loading_game' && (
          <div className="loading-rack loading-rack--loading" role="status">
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
            <button
              type="button"
              ref={retryBtnRef}
              className="primary-action-btn"
              aria-label="Back"
              title="Back"
            >
              <span className="ms-icon" aria-hidden="true">
                arrow_back
              </span>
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
              specTier={specTier}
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
              disabledGpuIds={disabledGpuIds}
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
              binaryLabels={binaryLabelsActive}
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
            specTier={specTier}
            binaryLabels={binaryLabelsActive}
            onNextRound={handleNextRound}
          />
        )}

        {screen === 'summary' && (
          <SessionSummary
            gameLength={gameLength}
            difficulty={difficulty}
            specTier={specTier}
            totalScore={totalScore}
            history={history}
            averageOutcome={averageOutcome}
            onReturnToSetup={() => {
              setLockVersion((v) => v + 1)
              setScreen('setup')
            }}
          />
        )}
      </main>
    </div>
  )
}
