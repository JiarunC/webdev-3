import {
  AI_API_ENDPOINT,
  AI_API_TOKEN,
  PHASE_5_PROMPTS,
  WRONG_GUESS_SNARK_PROMPTS,
} from '../aiPrompts.js'

// Strip any accidental emoji characters from external LLM output to honor the strict ban list.
function sanitizeAiText(raw) {
  const cleaned = String(raw || '')
    .replace(/[\p{Extended_Pictographic}\p{Emoji_Presentation}]/gu, '')
    .replace(/\/\//g, ' - ')
    .replace(/^["']|["']$/g, '')
    .replace(/\s+/g, ' ')
    .trim()
  return cleaned
}

export async function queryAiEndpoint(promptInput) {
  const response = await fetch(AI_API_ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${AI_API_TOKEN}`,
    },
    body: JSON.stringify({
      input: promptInput,
    }),
  })

  if (!response.ok) {
    throw new Error(`AI endpoint status ${response.status}`)
  }

  const data = await response.json()
  const rawText =
    data?.text ||
    data?.output_text ||
    data?.choices?.[0]?.message?.content ||
    ''
  return sanitizeAiText(rawText)
}

export async function fetchPhase5GameFacts(game) {
  const context = {
    gameName: game.name,
    releaseDate: game.released,
    developer: game.developers,
    publisher: game.publishers,
  }

  const results = await Promise.all(
    PHASE_5_PROMPTS.map(async (preset) => {
      try {
        const text = await queryAiEndpoint(preset.buildPrompt(context))
        return {
          id: preset.id,
          icon: preset.icon,
          text: text || `${game.released} - ${game.developers}`,
        }
      } catch {
        return {
          id: preset.id,
          icon: preset.icon,
          text: `${game.released} - ${game.developers}`,
        }
      }
    })
  )

  return results
}

function joinNaturalList(items, conjunction = 'and') {
  if (items.length === 0) return ''
  if (items.length === 1) return items[0]
  if (items.length === 2) return `${items[0]} ${conjunction} ${items[1]}`
  return `${items.slice(0, -1).join(', ')}, ${conjunction} ${items[items.length - 1]}`
}

export function buildWrongGuessSnarkContext({
  guessedGpu,
  guessedRam,
  guessedStorage,
  gpuCorrect = false,
  ramCorrect = false,
  storageCorrect = false,
}) {
  const wrongParts = []
  const wrongCategories = []
  const correctCategories = []

  if (!gpuCorrect) {
    wrongParts.push(`"${guessedGpu}" GPU`)
    wrongCategories.push('GPU')
  } else {
    correctCategories.push('GPU (graphics card)')
  }

  if (!ramCorrect) {
    wrongParts.push(`${guessedRam}GB RAM`)
    wrongCategories.push('RAM')
  } else {
    correctCategories.push('RAM (memory)')
  }

  if (!storageCorrect) {
    wrongParts.push(`${guessedStorage}GB disk space`)
    wrongCategories.push('disk space')
  } else {
    correctCategories.push('disk space (storage)')
  }

  const wrongGuessSummary = joinNaturalList(wrongParts, 'and')
  const wrongCategoryLabel = joinNaturalList(wrongCategories, 'and')
  const correctCategoryLabel = joinNaturalList(correctCategories, 'or')

  const restrictionRule =
    correctCategories.length > 0
      ? `Mock ONLY their ${wrongCategoryLabel}; do NOT mention, tease, or criticize ${correctCategoryLabel} because they guessed that right.`
      : 'Mock their wrong hardware guess.'

  return {
    hasWrongFields: wrongParts.length > 0,
    wrongGuessSummary,
    wrongCategoryLabel,
    restrictionRule,
  }
}

export async function fetchWrongGuessSnark({
  gameName,
  specTier = 'MIN',
  guessedGpu,
  guessedRam,
  guessedStorage,
  gpuCorrect = false,
  ramCorrect = false,
  storageCorrect = false,
  phase,
}) {
  const snarkContext = buildWrongGuessSnarkContext({
    guessedGpu,
    guessedRam,
    guessedStorage,
    gpuCorrect,
    ramCorrect,
    storageCorrect,
  })

  if (!snarkContext.hasWrongFields) {
    return ''
  }

  const specTierLabel = specTier === 'REC' ? 'recommended' : 'minimum'
  const templateFn =
    WRONG_GUESS_SNARK_PROMPTS[
      Math.floor(Math.random() * WRONG_GUESS_SNARK_PROMPTS.length)
    ]
  const prompt = templateFn({
    gameName,
    specTierLabel,
    wrongGuessSummary: snarkContext.wrongGuessSummary,
    wrongCategoryLabel: snarkContext.wrongCategoryLabel,
    restrictionRule: snarkContext.restrictionRule,
    phase,
  })

  try {
    const text = await queryAiEndpoint(prompt)
    return text || `Wrong ${snarkContext.wrongCategoryLabel}. Advancing phase.`
  } catch {
    return `Wrong ${snarkContext.wrongCategoryLabel}. Recalibrate and try again.`
  }
}
