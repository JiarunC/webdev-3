import { ACHIEVEMENT_BY_ID } from '../data/achievements.js'

const LOCKED_GAMES_MIN_KEY = 'spec_guesser_locked_games_p1_p2'
const LOCKED_GAMES_REC_KEY = 'spec_guesser_locked_games_p1_p2_rec'
const LOCKED_GAMES_META_KEY = 'spec_guesser_locked_games_details'
const AVERAGES_MAP_KEY = 'spec_guesser_setting_averages'
const AVERAGES_META_KEY = 'spec_guesser_setting_runs'
const BRAND_PICKS_KEY = 'spec_guesser_gpu_brand_picks'
const ACHIEVEMENTS_KEY = 'spec_guesser_achievements'
const ACTIVE_THEME_KEY = 'spec_guesser_active_theme'
const THEME_PULSE_SEEN_KEY = 'spec_guesser_theme_pulse_seen'
const BRAND_WINDOW_SIZE = 10

const LEGACY_KEY_MIGRATIONS = [
  ['hwgsr_locked_games_p1_p2', LOCKED_GAMES_MIN_KEY],
  ['hwgsr_locked_games_p1_p2_rec', LOCKED_GAMES_REC_KEY],
  ['hwgsr_locked_games_details', LOCKED_GAMES_META_KEY],
  ['hwgsr_setting_averages', AVERAGES_MAP_KEY],
  ['hwgsr_setting_runs', AVERAGES_META_KEY],
  ['hwgsr_gpu_brand_picks', BRAND_PICKS_KEY],
]

function migrateLegacyBrandingKeys() {
  if (typeof localStorage === 'undefined') return
  try {
    for (const [oldKey, newKey] of LEGACY_KEY_MIGRATIONS) {
      const oldVal = localStorage.getItem(oldKey)
      if (oldVal !== null) {
        if (localStorage.getItem(newKey) === null) {
          localStorage.setItem(newKey, oldVal)
        }
        localStorage.removeItem(oldKey)
      }
    }
  } catch {
    // Ignore storage access errors
  }
}

migrateLegacyBrandingKeys()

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

export function setGpuBrandAffinity(colorCode) {
  const normalized = String(colorCode || '').trim().toLowerCase()
  const brandByColor = {
    r: 'AMD',
    g: 'NVIDIA',
    b: 'Intel',
  }
  const brand = brandByColor[normalized]
  if (!brand) return getDominantGpuBrand()

  const filled = Array(BRAND_WINDOW_SIZE).fill(brand)
  try {
    localStorage.setItem(BRAND_PICKS_KEY, JSON.stringify(filled))
  } catch {
    // Ignore storage quota errors
  }
  return computeDominantBrand(filled)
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

const PREFILL_MIN_GAMES = [
  {
    id: 3498,
    name: 'Grand Theft Auto V',
    poster: 'https://media.rawg.io/media/games/20a/20aa03a10cda45239fe22d035c0ebe64.jpg',
  },
  {
    id: 4200,
    name: 'Portal 2',
    poster: 'https://media.rawg.io/media/games/2ba/2bac0e87cf45e5b508f227d281c9252a.jpg',
  },
  {
    id: 5286,
    name: 'Tomb Raider',
    poster: 'https://media.rawg.io/media/games/021/021c4e21a1824d2526f925eff6324653.jpg',
  },
]

const PREFILL_REC_GAMES = [
  {
    id: 3328,
    name: 'The Witcher 3: Wild Hunt',
    poster: 'https://media.rawg.io/media/games/618/618c2031a07bbff6b4f611f10b6bcdbc.jpg',
  },
  {
    id: 4291,
    name: 'Counter-Strike: Global Offensive',
    poster: 'https://media.rawg.io/media/games/736/73619bd336c894d6941d926bfd563946.jpg',
  },
]

const PREFILL_MODE_SCORES = [
  { length: 5, difficulty: 'Casual', tier: 'MIN', score: 110 },
  { length: 5, difficulty: 'Casual', tier: 'REC', score: 95 },
  { length: 5, difficulty: 'Normal', tier: 'MIN', score: 85 },
  { length: 5, difficulty: 'Normal', tier: 'REC', score: 75 },
  { length: 5, difficulty: 'Hard', tier: 'MIN', score: 65 },
  { length: 5, difficulty: 'Hard', tier: 'REC', score: 55 },
  { length: 10, difficulty: 'Casual', tier: 'MIN', score: 210 },
  { length: 10, difficulty: 'Casual', tier: 'REC', score: 185 },
  { length: 10, difficulty: 'Normal', tier: 'MIN', score: 170 },
  { length: 10, difficulty: 'Normal', tier: 'REC', score: 155 },
  { length: 10, difficulty: 'Hard', tier: 'MIN', score: 140 },
  { length: 10, difficulty: 'Hard', tier: 'REC', score: 125 },
]

export function prefillAllStorageForTesting() {
  const metaMap = getLockedGamesMetaMap()
  for (const game of [...PREFILL_MIN_GAMES, ...PREFILL_REC_GAMES]) {
    metaMap[String(game.id)] = {
      id: game.id,
      name: game.name,
      poster: game.poster,
    }
  }

  const minIds = PREFILL_MIN_GAMES.map((g) => g.id)
  const recIds = PREFILL_REC_GAMES.map((g) => g.id)

  const terribleAverages = {}
  const runsMap = {}
  for (const item of PREFILL_MODE_SCORES) {
    const key = formatSettingStorageKey(item.length, item.difficulty, item.tier)
    if (key) {
      terribleAverages[key] = item.score
      runsMap[key] = 1
    }
  }

  try {
    localStorage.setItem(LOCKED_GAMES_MIN_KEY, JSON.stringify(minIds))
    localStorage.setItem(LOCKED_GAMES_REC_KEY, JSON.stringify(recIds))
    localStorage.setItem(LOCKED_GAMES_META_KEY, JSON.stringify(metaMap))
    localStorage.setItem(AVERAGES_MAP_KEY, JSON.stringify(terribleAverages))
    localStorage.setItem(AVERAGES_META_KEY, JSON.stringify(runsMap))
  } catch {
    // Ignore storage quota errors
  }
}

export function getUnlockedAchievementIds() {
  try {
    const raw = localStorage.getItem(ACHIEVEMENTS_KEY)
    if (!raw) return new Set()
    const parsed = JSON.parse(raw)
    if (Array.isArray(parsed)) {
      return new Set(
        parsed.filter((id) => typeof id === 'string' && ACHIEVEMENT_BY_ID.has(id))
      )
    }
  } catch {
    // Ignore storage read errors
  }
  return new Set()
}

export function saveUnlockedAchievementIds(idIterable) {
  const validIds = Array.from(idIterable || []).filter(
    (id) => typeof id === 'string' && ACHIEVEMENT_BY_ID.has(id)
  )
  const nextSet = new Set(validIds)
  try {
    localStorage.setItem(ACHIEVEMENTS_KEY, JSON.stringify(Array.from(nextSet)))
  } catch {
    // Ignore storage write errors
  }
  return nextSet
}

export function getSavedTheme() {
  try {
    const raw = localStorage.getItem(ACTIVE_THEME_KEY)
    if (raw === 'default' || raw === 'christmas' || raw === 'snow') {
      return raw
    }
    if (raw === 'winter') {
      return 'snow'
    }
  } catch {
    // Ignore storage read errors
  }
  return null
}

export function saveActiveTheme(themeId) {
  const valid =
    themeId === 'christmas' || themeId === 'snow' ? themeId : 'default'
  try {
    localStorage.setItem(ACTIVE_THEME_KEY, valid)
  } catch {
    // Ignore storage write errors
  }
  return valid
}

const VALID_PULSE_THEMES = new Set(['christmas', 'snow'])

function sanitizePulseArray(arr) {
  if (!Array.isArray(arr)) return []
  return Array.from(
    new Set(arr.filter((id) => typeof id === 'string' && VALID_PULSE_THEMES.has(id)))
  )
}

export function getThemePulseSeen() {
  try {
    const raw = localStorage.getItem(THEME_PULSE_SEEN_KEY)
    if (!raw) return { button: [], tab: [], theme: [] }
    const parsed = JSON.parse(raw)
    if (parsed && typeof parsed === 'object') {
      return {
        button: sanitizePulseArray(parsed.button),
        tab: sanitizePulseArray(parsed.tab),
        theme: sanitizePulseArray(parsed.theme),
      }
    }
  } catch {
    // Ignore storage read errors
  }
  return { button: [], tab: [], theme: [] }
}

export function saveThemePulseSeen(nextSeen) {
  const clean = {
    button: sanitizePulseArray(nextSeen?.button),
    tab: sanitizePulseArray(nextSeen?.tab),
    theme: sanitizePulseArray(nextSeen?.theme),
  }
  try {
    localStorage.setItem(THEME_PULSE_SEEN_KEY, JSON.stringify(clean))
  } catch {
    // Ignore storage write errors
  }
  return clean
}

export function clearAllStorage() {
  try {
    localStorage.clear()
  } catch {
    // Ignore storage clear errors
  }
}
