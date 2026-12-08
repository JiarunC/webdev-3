import {
  buildBrandGpuCounterparts,
  matchGpusFromRequirementText,
} from '../data/gpuService.js'
import { normalizeSpecTier } from './storageService.js'

const RAWG_API_KEY = '4aad690728014c599a2ea8e0cfa8606b'
const RAWG_BASE = 'https://api.rawg.io/api'
const MAX_RELEASE_DATE = '2026-05-31'
const FETCH_TIMEOUT_MS = 8000

const DLC_KEYWORDS = [
  'soundtrack',
  'ost',
  'artbook',
  'season pass',
  'expansion',
  'dlc',
  'demo',
  'playtest',
  'pack',
  'bundle',
  'upgrade',
  'prologue',
  'beta',
  'trial',
]

// Session-level caches to avoid redundant RAWG round-trips and reuse extra hydrated winners
const pageResultsCache = new Map()
const spareValidatedGames = []
const spareIds = new Set()

function stripHtmlToLines(html) {
  return String(html || '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(li|p|div|ul|tr)>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/\r/g, '\n')
    .split('\n')
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .filter(Boolean)
}

function parseSizeInGb(line) {
  if (!line) return null
  const gbMatch = line.match(/(\d+(?:\.\d+)?)\s*GB\b/i)
  if (gbMatch) {
    const val = Math.round(Number(gbMatch[1]))
    return val >= 1 ? val : 1
  }
  const mbMatch = line.match(/(\d+(?:\.\d+)?)\s*MB\b/i)
  if (mbMatch) {
    const mb = Number(mbMatch[1])
    if (mb >= 256) {
      return Math.max(1, Math.round(mb / 1024))
    }
  }
  return null
}

// Some RAWG entries concatenate "Minimum: ... Recommended: ..." inside `requirements.minimum`.
// Split them cleanly so MIN never bleeds into REC lines and missing `recommended` fields recover.
export function splitRequirementTexts(rawMinText, rawRecText) {
  const minLines = stripHtmlToLines(rawMinText)
  let cleanMinLines = minLines
  let embeddedRecLines = []

  const recHeaderIdx = minLines.findIndex(
    (line, idx) => idx > 0 && /^recommended\s*:?/i.test(line)
  )
  if (recHeaderIdx !== -1) {
    cleanMinLines = minLines.slice(0, recHeaderIdx)
    embeddedRecLines = minLines.slice(recHeaderIdx)
  }

  const explicitRecLines = stripHtmlToLines(rawRecText)
  const finalRecLines =
    explicitRecLines.length > 0 ? explicitRecLines : embeddedRecLines

  return {
    minText: cleanMinLines.join('\n'),
    recText: finalRecLines.join('\n'),
  }
}

export function extractStorageGbFromText(rawText) {
  if (!rawText) return null
  const lines = stripHtmlToLines(rawText)
  if (lines.length === 0) return null
  const joined = lines.join('\n')

  let storageLine = lines.find((l) =>
    /\b(storage|hard drive|hard disk|disk space|available space|hd space)\s*:/i.test(l)
  )
  if (!storageLine) {
    const inlineStorage = joined.match(
      /(?:storage|hard drive|hard disk space|disk space)\s*:\s*([^\n;]+)/i
    )
    storageLine = inlineStorage ? inlineStorage[1] : null
  }
  if (!storageLine) {
    const spaceFallback = joined.match(
      /(\d+(?:\.\d+)?\s*(?:GB|MB))\s+available\s+space/i
    )
    storageLine = spaceFallback ? spaceFallback[1] : null
  }

  const storageGb = parseSizeInGb(storageLine)
  if (!storageGb || storageGb < 1 || storageGb > 250) return null
  return storageGb
}

export function parsePcRequirements(rawText, gpuCatalog, options = {}) {
  if (!rawText) return null
  const lines = stripHtmlToLines(rawText)
  if (lines.length === 0) return null

  const joined = lines.join('\n')

  // Extract Memory / RAM line
  let memoryLine = lines.find((l) => /\b(memory|ram)\s*:/i.test(l))
  if (!memoryLine) {
    const inlineMem = joined.match(/(?:memory|ram)\s*:\s*([^\n;]+)/i)
    memoryLine = inlineMem ? inlineMem[1] : null
  }
  if (!memoryLine) {
    const ramFallback = joined.match(/(\d+(?:\.\d+)?\s*(?:GB|MB))\s+RAM\b/i)
    memoryLine = ramFallback ? ramFallback[1] : null
  }

  // Extract Storage / Hard Drive line (falls back to Minimum's storage for Recommended specs when omitted)
  const explicitStorageGb = extractStorageGbFromText(joined)
  const storageGb = explicitStorageGb || options.fallbackStorageGb || null

  // Extract Graphics / GPU line
  let graphicsLine = lines.find((l) => /\b(graphics|video card|video|gpu)\s*:/i.test(l))
  if (!graphicsLine) {
    const inlineGpu = joined.match(/(?:graphics|video card|video|gpu)\s*:\s*([^\n;]+)/i)
    graphicsLine = inlineGpu ? inlineGpu[1] : null
  }

  const memoryGb = parseSizeInGb(memoryLine)
  const matchedGpus = matchGpusFromRequirementText(graphicsLine, gpuCatalog)

  if (
    !memoryGb ||
    memoryGb < 1 ||
    memoryGb > 64 ||
    !storageGb ||
    storageGb < 1 ||
    storageGb > 250 ||
    matchedGpus.length === 0
  ) {
    return null
  }

  const counterparts = buildBrandGpuCounterparts(matchedGpus, gpuCatalog)
  if (!counterparts) return null

  return {
    gpus: counterparts.allTargets,
    explicitGpus: matchedGpus,
    byBrand: counterparts.byBrand,
    primaryGpu: matchedGpus[0],
    memoryGb,
    storageGb,
    rawGraphics: graphicsLine
      .replace(/^(?:graphics|video card|video|gpu)\s*:\s*/i, '')
      .trim(),
  }
}

export function hasSpecsForTier(game, specTier = 'MIN') {
  if (!game) return false
  const tier = normalizeSpecTier(specTier)
  return tier === 'REC' ? Boolean(game.recSpecs) : Boolean(game.minSpecs)
}

export function resolveGameForSpecTier(game, specTier = 'MIN') {
  if (!game) return null
  const tier = normalizeSpecTier(specTier)
  const activeSpecs = tier === 'REC' ? game.recSpecs : game.minSpecs
  if (!activeSpecs) return null
  return {
    ...game,
    specTier: tier,
    specs: activeSpecs,
  }
}

export function getPageRangeForDifficulty(difficulty) {
  // Ordered by "-added" (RAWG popularity ordering) with stores=1 (Steam PC games) & page_size=40:
  // Casual: pages 1..20
  // Normal: pages 1..70
  // Hard: pages 1..70
  if (difficulty === 'Casual') {
    return { minPage: 1, maxPage: 20 }
  }
  return { minPage: 1, maxPage: 70 }
}

export function preloadGameMediaAssets(game) {
  if (!game || typeof Image === 'undefined') return
  const urls = [
    game.poster,
    ...(Array.isArray(game.screenshots) ? game.screenshots : []),
    ...(Array.isArray(game.movies)
      ? game.movies.map((m) => m?.preview).filter(Boolean)
      : []),
  ].filter(Boolean)

  for (const url of urls) {
    const img = new Image()
    img.decoding = 'async'
    img.src = url
  }
}

function shuffleArray(arr) {
  const copy = [...arr]
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    const tmp = copy[i]
    copy[i] = copy[j]
    copy[j] = tmp
  }
  return copy
}

function looksLikeDlcOrNonGame(name) {
  const lower = String(name || '').toLowerCase()
  return DLC_KEYWORDS.some((kw) => {
    const regex = new RegExp(`\\b${kw}\\b`, 'i')
    return regex.test(lower)
  })
}

async function fetchJson(url, timeoutMs = FETCH_TIMEOUT_MS) {
  const controller = new AbortController()
  const timerId = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const res = await fetch(url, { signal: controller.signal })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    return await res.json()
  } finally {
    clearTimeout(timerId)
  }
}

function takeCachedSpareGame(minPage, maxPage, excludedIds, specTier) {
  for (let i = 0; i < spareValidatedGames.length; i += 1) {
    const candidate = spareValidatedGames[i]
    if (excludedIds.has(candidate.id)) {
      continue
    }
    if (!hasSpecsForTier(candidate, specTier)) {
      continue
    }
    if (candidate.sourcePage >= minPage && candidate.sourcePage <= maxPage) {
      spareValidatedGames.splice(i, 1)
      spareIds.delete(candidate.id)
      return resolveGameForSpecTier(candidate, specTier)
    }
  }
  return null
}

function stashSpareGame(game) {
  if (!game?.id || spareIds.has(game.id)) return
  if (spareValidatedGames.length >= 30) return
  spareIds.add(game.id)
  spareValidatedGames.push(game)
  preloadGameMediaAssets(game)
}

async function validateAndHydrateCandidate(
  listItem,
  gpuCatalog,
  sourcePage,
  specTier = 'MIN'
) {
  if (!listItem?.id || !listItem.name || !listItem.background_image) return null
  if (listItem.tba || !listItem.released || listItem.released >= '2026-06-01') return null
  if (looksLikeDlcOrNonGame(listItem.name)) return null

  const detail = await fetchJson(`${RAWG_BASE}/games/${listItem.id}?key=${RAWG_API_KEY}`)

  // Must not be DLC / child addition
  if ((detail.parents_count || 0) > 0) return null
  if (!detail.name || !detail.background_image) return null
  if (detail.tba || !detail.released || detail.released >= '2026-06-01') return null

  // Must have Developer & Publisher
  const developers = Array.isArray(detail.developers)
    ? detail.developers.map((d) => d.name).filter(Boolean)
    : []
  const publishers = Array.isArray(detail.publishers)
    ? detail.publishers.map((p) => p.name).filter(Boolean)
    : []
  if (developers.length === 0 || publishers.length === 0) return null

  // Must have at least 1 video and at least 2 screenshots reported
  if ((detail.movies_count || 0) < 1) return null
  if ((detail.screenshots_count || 0) < 2) return null

  // Must have PC platform entry with parseable requirements for the requested tier
  const pcPlatform = Array.isArray(detail.platforms)
    ? detail.platforms.find((p) => p?.platform?.id === 4 || p?.platform?.slug === 'pc')
    : null
  if (!pcPlatform) return null

  const rawMinText =
    pcPlatform.requirements?.minimum || pcPlatform.requirements_en?.minimum || ''
  const rawRecText =
    pcPlatform.requirements?.recommended || pcPlatform.requirements_en?.recommended || ''

  const { minText, recText } = splitRequirementTexts(rawMinText, rawRecText)
  const minFallbackStorageGb = extractStorageGbFromText(minText)

  const minSpecs = parsePcRequirements(minText, gpuCatalog)
  const recSpecs = parsePcRequirements(recText, gpuCatalog, {
    fallbackStorageGb: minSpecs?.storageGb || minFallbackStorageGb,
  })

  const tier = normalizeSpecTier(specTier)
  const activeSpecs = tier === 'REC' ? recSpecs : minSpecs
  if (!activeSpecs) return null

  // Reuse inline short_screenshots from the list payload when >= 2 screenshots exist,
  // saving an extra RAWG network round-trip per game.
  const inlineScreenshots = Array.isArray(listItem.short_screenshots)
    ? listItem.short_screenshots
        .filter((s) => s && s.id !== -1 && s.image && s.image !== detail.background_image)
        .map((s) => s.image)
        .slice(0, 5)
    : []

  const [screenshotsData, moviesData] = await Promise.all([
    inlineScreenshots.length >= 2
      ? Promise.resolve(null)
      : fetchJson(
          `${RAWG_BASE}/games/${listItem.id}/screenshots?key=${RAWG_API_KEY}&page_size=6`
        ),
    fetchJson(`${RAWG_BASE}/games/${listItem.id}/movies?key=${RAWG_API_KEY}`),
  ])

  const screenshots =
    inlineScreenshots.length >= 2
      ? inlineScreenshots
      : Array.isArray(screenshotsData?.results)
        ? screenshotsData.results
            .filter((s) => s && !s.is_deleted && s.image)
            .map((s) => s.image)
            .slice(0, 5)
        : []

  if (screenshots.length < 2) return null

  const movies = Array.isArray(moviesData?.results)
    ? moviesData.results
        .map((m) => ({
          id: m.id,
          name: m.name || 'Trailer',
          preview: m.preview || detail.background_image,
          videoUrl: m.data?.['480'] || m.data?.max || '',
          hdUrl: m.data?.max || m.data?.['480'] || '',
        }))
        .filter((m) => Boolean(m.videoUrl))
    : []

  if (movies.length < 1) return null

  const cleanDescription = String(
    detail.description_raw || stripHtmlToLines(detail.description).join(' ') || ''
  )
    .replace(/\s+/g, ' ')
    .trim()

  return {
    id: detail.id,
    sourcePage,
    name: detail.name,
    poster: detail.background_image,
    released: detail.released,
    developers: developers.join(', '),
    publishers: publishers.join(', '),
    description: cleanDescription || `${detail.name} (${detail.released}).`,
    screenshots,
    movies,
    added: detail.added || listItem.added || 0,
    minSpecs,
    recSpecs,
    specTier: tier,
    specs: activeSpecs,
  }
}

// Resolve immediately on the FIRST valid candidate in the batch instead of waiting
// for the slowest request; stash any additional valid finishers for future rounds.
function raceBatchForFirstValidGame(
  batch,
  gpuCatalog,
  sourcePage,
  excludedIds,
  specTier
) {
  return new Promise((resolve) => {
    let settled = false
    let remaining = batch.length

    if (remaining === 0) {
      resolve(null)
      return
    }

    for (const candidate of batch) {
      validateAndHydrateCandidate(candidate, gpuCatalog, sourcePage, specTier)
        .catch(() => null)
        .then((hydrated) => {
          remaining -= 1
          if (hydrated && !excludedIds.has(hydrated.id)) {
            if (!settled) {
              settled = true
              preloadGameMediaAssets(hydrated)
              resolve(hydrated)
              return
            }
            stashSpareGame(hydrated)
          }
          if (!settled && remaining === 0) {
            settled = true
            resolve(null)
          }
        })
    }
  })
}

export async function fetchGameSummaryById(gameId) {
  const detail = await fetchJson(`${RAWG_BASE}/games/${gameId}?key=${RAWG_API_KEY}`)
  return {
    id: detail.id,
    name: detail.name || `Game #${gameId}`,
    poster: detail.background_image || '',
  }
}

export async function fetchValidRandomGame({
  difficulty = 'Normal',
  specTier = 'MIN',
  excludedIds = new Set(),
  gpuCatalog = [],
}) {
  const tier = normalizeSpecTier(specTier)
  const { minPage, maxPage } = getPageRangeForDifficulty(difficulty)

  const cachedWinner = takeCachedSpareGame(minPage, maxPage, excludedIds, tier)
  if (cachedWinner) {
    return cachedWinner
  }

  const triedPages = new Set()
  const maxAttempts = tier === 'REC' ? 18 : 12

  for (let pageAttempt = 0; pageAttempt < maxAttempts; pageAttempt += 1) {
    let page = minPage + Math.floor(Math.random() * (maxPage - minPage + 1))
    let guard = 0
    while (triedPages.has(page) && guard < 20) {
      page = minPage + Math.floor(Math.random() * (maxPage - minPage + 1))
      guard += 1
    }
    triedPages.add(page)

    let rawResults = pageResultsCache.get(page) || null
    if (!rawResults) {
      const listUrl =
        `${RAWG_BASE}/games?key=${RAWG_API_KEY}` +
        `&platforms=4&stores=1&exclude_additions=true` +
        `&dates=2007-01-01,${MAX_RELEASE_DATE}` +
        `&ordering=-added&page_size=40&page=${page}`

      try {
        const listJson = await fetchJson(listUrl)
        rawResults = Array.isArray(listJson?.results) ? listJson.results : []
        if (rawResults.length > 0) {
          pageResultsCache.set(page, rawResults)
        }
      } catch {
        continue
      }
    }

    const candidates = shuffleArray(rawResults).filter(
      (item) =>
        item &&
        item.id &&
        !excludedIds.has(item.id) &&
        !spareIds.has(item.id) &&
        item.background_image &&
        item.released &&
        item.released < '2026-06-01' &&
        !item.tba &&
        !looksLikeDlcOrNonGame(item.name) &&
        Array.isArray(item.short_screenshots) &&
        item.short_screenshots.length >= 3
    )

    // Probe 6 candidates concurrently, returning immediately on the first valid hit
    const batchSize = 6
    for (let i = 0; i < candidates.length; i += batchSize) {
      const batch = candidates.slice(i, i + batchSize)
      const winner = await raceBatchForFirstValidGame(
        batch,
        gpuCatalog,
        page,
        excludedIds,
        tier
      )
      if (winner) {
        return winner
      }
    }
  }

  throw new Error('Could not locate a qualifying PC game from RAWG. Try again.')
}
