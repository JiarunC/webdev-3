const LOCKED_GAMES_MIN_KEY = 'hwgsr_locked_games_p1_p2'
const LOCKED_GAMES_REC_KEY = 'hwgsr_locked_games_p1_p2_rec'
const LOCKED_GAMES_META_KEY = 'hwgsr_locked_games_details'
const AVERAGES_MAP_KEY = 'hwgsr_setting_averages'
const AVERAGES_META_KEY = 'hwgsr_setting_runs'
const BRAND_PICKS_KEY = 'hwgsr_gpu_brand_picks'
const BRAND_WINDOW_SIZE = 10

export function normalizeSpecTier(specTier) {
  return specTier === 'REC' ? 'REC' : 'MIN'
}

function getLockedStorageKey(specTier = 'MIN') {
  return normalizeSpecTier(specTier) === 'REC'
    ? LOCKED_GAMES_REC_KEY
    : LOCKED_GAMES_MIN_KEY
}

export function computeDominantBrand(picks) {
  if (!Array.isArray(picks) || picks.length < 3) return null
  const counts = { NVIDIA: 0, AMD: 0, Intel: 0 }
  for (const b of picks) {
    if (counts[b] !== undefined) {
      counts[b] += 1
    }
  }
  const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1])
  const [topBrand, topCount] = sorted[0]

  if (topCount / picks.length >= 0.9) {
    return topBrand
  }
  return null
}

export function getDominantGpuBrand() {
  try {
    const raw = localStorage.getItem(BRAND_PICKS_KEY)
    const picks = raw ? JSON.parse(raw) : []
    return computeDominantBrand(picks)
  } catch {
    return null
  }
}

export function recordGpuBrandPick(manufacturer) {
  if (!manufacturer) return getDominantGpuBrand()
  let picks = []
  try {
    const raw = localStorage.getItem(BRAND_PICKS_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    if (Array.isArray(parsed)) picks = parsed
  } catch {
    picks = []
  }

  const updated = [...picks, manufacturer].slice(-BRAND_WINDOW_SIZE)
  try {
    localStorage.setItem(BRAND_PICKS_KEY, JSON.stringify(updated))
  } catch {
    // Ignore storage quota errors
  }
  return computeDominantBrand(updated)
}

function getLengthStoragePrefix(gameLength) {
  const num = Number(gameLength)
  if (num === 5) return 'Short-5-Game'
  if (num === 10) return 'Short-10-Game'
  return `Long-${num}-Game`
}

export function formatSettingStorageKey(gameLength, difficulty, specTier = 'MIN') {
  if (gameLength === 'Infinite') return null
  const prefix = getLengthStoragePrefix(gameLength)
  const tier = normalizeSpecTier(specTier)
  return `${prefix}-${difficulty}-${tier}`
}

function formatLegacyMinStorageKey(gameLength, difficulty) {
  if (gameLength === 'Infinite') return null
  const prefix = getLengthStoragePrefix(gameLength)
  return `${prefix}-${difficulty}`
}

export function getLockedGameIds(specTier = 'MIN') {
  const storageKey = getLockedStorageKey(specTier)
  try {
    const raw = localStorage.getItem(storageKey)
    if (!raw) return new Set()
    const parsed = JSON.parse(raw)
    if (Array.isArray(parsed)) {
      return new Set(parsed.map((id) => Number(id)).filter(Boolean))
    }
  } catch {
    // Ignore storage read errors
  }
  return new Set()
}

export function getLockedGamesMetaMap() {
  try {
    const raw = localStorage.getItem(LOCKED_GAMES_META_KEY)
    const parsed = raw ? JSON.parse(raw) : {}
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

export function cacheLockedGameDetails(game) {
  if (!game?.id) return
  const metaMap = getLockedGamesMetaMap()
  metaMap[String(game.id)] = {
    id: Number(game.id),
    name: game.name || `Game #${game.id}`,
    poster: game.poster || '',
  }
  try {
    localStorage.setItem(LOCKED_GAMES_META_KEY, JSON.stringify(metaMap))
  } catch {
    // Ignore storage quota errors
  }
}

export function saveLockedGame(game, specTier = 'MIN') {
  const gameId = typeof game === 'object' ? game?.id : game
  if (!gameId) return getLockedGameIds(specTier)
  const storageKey = getLockedStorageKey(specTier)
  const existing = getLockedGameIds(specTier)
  existing.add(Number(gameId))
  try {
    localStorage.setItem(storageKey, JSON.stringify(Array.from(existing)))
  } catch {
    // Ignore storage quota errors
  }
  if (typeof game === 'object' && game?.name) {
    cacheLockedGameDetails(game)
  }
  return existing
}

export function saveLockedGameId(gameId, specTier = 'MIN') {
  return saveLockedGame(gameId, specTier)
}

export function getLockedGamesEntries(specTier = 'MIN') {
  const ids = Array.from(getLockedGameIds(specTier))
  const metaMap = getLockedGamesMetaMap()
  const entries = []
  const missingIds = []

  for (const id of ids) {
    const found = metaMap[String(id)]
    if (found && found.name && found.poster) {
      entries.push(found)
    } else {
      missingIds.push(id)
      entries.push({
        id,
        name: found?.name || `Loading #${id}...`,
        poster: found?.poster || '',
      })
    }
  }

  return { entries, missingIds }
}

export function getAllSavedAverages() {
  try {
    const raw = localStorage.getItem(AVERAGES_MAP_KEY)
    return raw ? JSON.parse(raw) : {}
  } catch {
    return {}
  }
}

export function getSavedAverageForSetting(gameLength, difficulty, specTier = 'MIN') {
  const tier = normalizeSpecTier(specTier)
  const key = formatSettingStorageKey(gameLength, difficulty, tier)
  if (!key) return null
  const averages = getAllSavedAverages()
  if (typeof averages[key] === 'number') {
    return averages[key]
  }
  // Preserve pre-existing MIN averages saved before MIN/REC key split
  if (tier === 'MIN') {
    const legacyKey = formatLegacyMinStorageKey(gameLength, difficulty)
    if (legacyKey && typeof averages[legacyKey] === 'number') {
      return averages[legacyKey]
    }
  }
  return null
}

export function recordCompletedSessionScore(
  gameLength,
  difficulty,
  specTier = 'MIN',
  totalScore = 0
) {
  const tier = normalizeSpecTier(specTier)
  const key = formatSettingStorageKey(gameLength, difficulty, tier)
  if (!key) {
    return {
      saved: false,
      improved: false,
      isFirstRun: false,
      previousAverage: null,
      newAverage: null,
      settingKey: null,
    }
  }

  let averages = {}
  let runsMap = {}
  try {
    averages = JSON.parse(localStorage.getItem(AVERAGES_MAP_KEY) || '{}')
    runsMap = JSON.parse(localStorage.getItem(AVERAGES_META_KEY) || '{}')
  } catch {
    averages = {}
    runsMap = {}
  }

  let prevAvg = typeof averages[key] === 'number' ? averages[key] : null
  let prevRuns = typeof runsMap[key] === 'number' ? runsMap[key] : 0

  // Migrate legacy un-suffixed MIN record if present
  if (prevAvg === null && tier === 'MIN') {
    const legacyKey = formatLegacyMinStorageKey(gameLength, difficulty)
    if (legacyKey && typeof averages[legacyKey] === 'number') {
      prevAvg = averages[legacyKey]
      prevRuns = typeof runsMap[legacyKey] === 'number' ? runsMap[legacyKey] : 1
      delete averages[legacyKey]
      delete runsMap[legacyKey]
    }
  }

  const nextRuns = prevRuns + 1
  const exactNewAvg =
    prevAvg === null ? totalScore : (prevAvg * prevRuns + totalScore) / nextRuns
  const roundedNewAvg = Math.round(exactNewAvg)
  const improved = prevAvg !== null && exactNewAvg > prevAvg

  averages[key] = roundedNewAvg
  runsMap[key] = nextRuns

  try {
    localStorage.setItem(AVERAGES_MAP_KEY, JSON.stringify(averages))
    localStorage.setItem(AVERAGES_META_KEY, JSON.stringify(runsMap))
  } catch {
    // Ignore storage write errors
  }

  return {
    saved: true,
    improved,
    isFirstRun: prevAvg === null,
    previousAverage: prevAvg,
    newAverage: roundedNewAvg,
    runs: nextRuns,
    settingKey: key,
  }
}
