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

export async function fetchWrongGuessSnark({
  gameName,
  guessedGpu,
  guessedRam,
  guessedStorage,
  phase,
}) {
  const templateFn =
    WRONG_GUESS_SNARK_PROMPTS[
      Math.floor(Math.random() * WRONG_GUESS_SNARK_PROMPTS.length)
    ]
  const prompt = templateFn({
    gameName,
    guessedGpu,
    guessedRam,
    guessedStorage,
    phase,
  })

  try {
    const text = await queryAiEndpoint(prompt)
    return text || 'Spec mismatch. Advancing signal phase.'
  } catch {
    return 'Spec mismatch. Your hardware intuition needs recalibration.'
  }
}
