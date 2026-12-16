// Centralized AI prompt variables — edit here to customize Phase 5 facts and wrong-guess snark.

export const AI_API_ENDPOINT = 'https://cse2004.com/api/openai/responses'
export const AI_API_TOKEN = 'jenfqj825pc1'

// 3 preselected prompts sent to the AI bot in Phase 5 to fetch ultra-concise game facts.
export const PHASE_5_PROMPTS = [
  {
    id: 'engine_visuals',
    icon: 'view_in_ar',
    label: 'AI Fact: Engine and Visual Style',
    buildPrompt: ({ gameName, releaseDate, developer }) =>
      `In maximum 10 plain words, state the engine and visual style (2D, 3D, pixel, stylized, photorealistic) of PC game "${gameName}" (${releaseDate}) by ${developer}. Never state GPU, RAM, or GB numbers. No emojis. No double slashes.`,
  },
  {
    id: 'world_scale',
    icon: 'public',
    label: 'AI Fact: World Scale',
    buildPrompt: ({ gameName, releaseDate }) =>
      `In maximum 10 plain words, state the map scope or asset density of PC game "${gameName}" (${releaseDate}). Never state GPU, RAM, or GB numbers. No emojis. No double slashes.`,
  },
  {
    id: 'gameplay_load',
    icon: 'memory',
    label: 'AI Fact: Gameplay Load',
    buildPrompt: ({ gameName, developer }) =>
      `In maximum 10 plain words, state the genre and simulation load (physics, crowds, fast action, or lightweight) of "${gameName}" by ${developer}. Never state hardware specs. No emojis. No double slashes.`,
  },
]

// Predefined snarky prompt templates used upon a wrong guess.
// Only wrong fields are included in `wrongGuessSummary` and `wrongCategoryLabel`.
export const WRONG_GUESS_SNARK_PROMPTS = [
  ({ gameName, specTierLabel = 'minimum', wrongGuessSummary, wrongCategoryLabel, restrictionRule }) =>
    `Write a brutal, dry, snarky remark in maximum 10 words roasting someone who guessed ${wrongGuessSummary} for "${gameName}" (${specTierLabel} PC specs). ${restrictionRule} Focus strictly on ${wrongCategoryLabel}. Never spoil the real specs. No emojis. Repeating the specs is discouraged.`,

  ({ gameName, specTierLabel = 'minimum', wrongGuessSummary, wrongCategoryLabel, restrictionRule, phase }) =>
    `Write a deadpan sarcastic 10-word roast mocking a player's wrong ${specTierLabel} ${wrongCategoryLabel} guess (${wrongGuessSummary}) on phase ${phase} for "${gameName}". ${restrictionRule} Do not reveal real specs. No emojis. Repeating the specs is discouraged.`,

  ({ gameName, specTierLabel = 'minimum', wrongGuessSummary, wrongCategoryLabel, restrictionRule }) =>
    `In maximum 10 words, make a sharp snarky remark mocking ONLY the wrong ${specTierLabel} ${wrongCategoryLabel} guess of ${wrongGuessSummary} for "${gameName}". ${restrictionRule} Never state the actual numbers. No emojis. Repeating the specs is discouraged.`,

  ({ gameName, specTierLabel = 'minimum', wrongGuessSummary, restrictionRule }) =>
    `Give a dry 9-word hardware elitist roast about guessing ${wrongGuessSummary} as the ${specTierLabel} spec for "${gameName}". ${restrictionRule} Do not give away the answer. No emojis. Repeating the specs is discouraged.`,
]
