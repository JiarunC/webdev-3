import {
  buildBrandGpuCounterparts,
  matchGpusFromRequirementText,
} from '../data/gpuService.js'

const RAWG_API_KEY = '4aad690728014c599a2ea8e0cfa8606b'
const RAWG_BASE = 'https://api.rawg.io/api'
const MAX_RELEASE_DATE = '2026-05-31'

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
  // Match patterns like "8 GB", "512 MB", "60GB", "1.5 GB"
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

export function parsePcRequirements(rawMinimumText, gpuCatalog) {
  if (!rawMinimumText) return null
  const lines = stripHtmlToLines(rawMinimumText)
  if (lines.length === 0) return null

  const joined = lines.join('\n')

  // Extract Memory / RAM line
  let memoryLine = lines.find((l) => /\b(memory|ram)\s*:/i.test(l))
  if (!memoryLine) {
    const inlineMem = joined.match(/(?:memory|ram)\s*:\s*([^\n;]+)/i)
    memoryLine = inlineMem ? inlineMem[1] : null
  }
  if (!memoryLine) {
    // Fallback: look for "X GB RAM"
    const ramFallback = joined.match(/(\d+(?:\.\d+)?\s*(?:GB|MB))\s+RAM\b/i)
    memoryLine = ramFallback ? ramFallback[1] : null
  }

  // Extract Storage / Hard Drive line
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
    const spaceFallback = joined.match(/(\d+(?:\.\d+)?\s*(?:GB|MB))\s+available\s+space/i)
    storageLine = spaceFallback ? spaceFallback[1] : null
  }

  // Extract Graphics / GPU line
  let graphicsLine = lines.find((l) => /\b(graphics|video card|video|gpu)\s*:/i.test(l))
  if (!graphicsLine) {
    const inlineGpu = joined.match(/(?:graphics|video card|video|gpu)\s*:\s*([^\n;]+)/i)
    graphicsLine = inlineGpu ? inlineGpu[1] : null
  }

  const memoryGb = parseSizeInGb(memoryLine)
  const storageGb = parseSizeInGb(storageLine)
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
    rawGraphics: graphicsLine.replace(/^(?:graphics|video card|video|gpu)\s*:\s*/i, '').trim(),
  }
}

function getPageRangeForDifficulty(difficulty) {
  // Ordered by "-added" (RAWG popularity ordering) with stores=1 (Steam PC games) & page_size=40:
  // Casual: top popular hits (pages 1..10)
  // Normal: unrestricted across the catalog (pages 1..70)
  // Indie: not-so-popular / lesser-known games (pages 24..75)
  if (difficulty === 'Casual') {
    return { minPage: 1, maxPage: 10 }
  }
  if (difficulty === 'Indie') {
    return { minPage: 24, maxPage: 75 }
  }
  return { minPage: 1, maxPage: 70 }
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

async function fetchJson(url) {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res.json()
}

async function validateAndHydrateCandidate(listItem, gpuCatalog, difficulty) {
  if (!listItem?.id || !listItem.name || !listItem.background_image) return null
  if (listItem.tba || !listItem.released || listItem.released >= '2026-06-01') return null
  if (looksLikeDlcOrNonGame(listItem.name)) return null

  // Extra popularity guard for Indie difficulty
  if (difficulty === 'Indie' && typeof listItem.added === 'number' && listItem.added > 2600) {
    return null
  }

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

  // Must have PC platform entry with parseable Minimum requirements
  const pcPlatform = Array.isArray(detail.platforms)
    ? detail.platforms.find((p) => p?.platform?.id === 4 || p?.platform?.slug === 'pc')
    : null
  if (!pcPlatform) return null

  const minReqText =
    pcPlatform.requirements?.minimum || pcPlatform.requirements_en?.minimum || ''
  const parsedSpecs = parsePcRequirements(minReqText, gpuCatalog)
  if (!parsedSpecs) return null

  // Fetch screenshots & movies in parallel to verify actual media URLs
  const [screenshotsData, moviesData] = await Promise.all([
    fetchJson(`${RAWG_BASE}/games/${listItem.id}/screenshots?key=${RAWG_API_KEY}&page_size=6`),
    fetchJson(`${RAWG_BASE}/games/${listItem.id}/movies?key=${RAWG_API_KEY}`),
  ])

  const screenshots = Array.isArray(screenshotsData?.results)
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
    name: detail.name,
    poster: detail.background_image,
    released: detail.released,
    developers: developers.join(', '),
    publishers: publishers.join(', '),
    description: cleanDescription || `${detail.name} (${detail.released}).`,
    screenshots,
    movies,
    added: detail.added || listItem.added || 0,
    specs: parsedSpecs,
  }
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
  excludedIds = new Set(),
  gpuCatalog = [],
}) {
  const { minPage, maxPage } = getPageRangeForDifficulty(difficulty)
  const triedPages = new Set()

  for (let pageAttempt = 0; pageAttempt < 12; pageAttempt += 1) {
    let page = minPage + Math.floor(Math.random() * (maxPage - minPage + 1))
    let guard = 0
    while (triedPages.has(page) && guard < 20) {
      page = minPage + Math.floor(Math.random() * (maxPage - minPage + 1))
      guard += 1
    }
    triedPages.add(page)

    const listUrl =
      `${RAWG_BASE}/games?key=${RAWG_API_KEY}` +
      `&platforms=4&stores=1&exclude_additions=true` +
      `&dates=2007-01-01,${MAX_RELEASE_DATE}` +
      `&ordering=-added&page_size=40&page=${page}`

    let listJson = null
    try {
      listJson = await fetchJson(listUrl)
    } catch {
      continue
    }

    const candidates = shuffleArray(listJson?.results || []).filter(
      (item) =>
        item &&
        item.id &&
        !excludedIds.has(item.id) &&
        item.background_image &&
        item.released &&
        item.released < '2026-06-01' &&
        !item.tba &&
        !looksLikeDlcOrNonGame(item.name) &&
        Array.isArray(item.short_screenshots) &&
        item.short_screenshots.length >= 3
    )

    // Probe candidates in parallel batches of 5 for fast discovery
    const batchSize = 5
    for (let i = 0; i < candidates.length; i += batchSize) {
      const batch = candidates.slice(i, i + batchSize)
      const hydratedResults = await Promise.all(
        batch.map((candidate) =>
          validateAndHydrateCandidate(candidate, gpuCatalog, difficulty).catch(() => null)
        )
      )
      const winner = hydratedResults.find(Boolean)
      if (winner) {
        return winner
      }
    }
  }

  throw new Error('Could not locate a qualifying PC game from RAWG. Try again.')
}
