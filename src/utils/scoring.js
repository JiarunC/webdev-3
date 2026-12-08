const STREAK_BONUS_BY_PHASE = {
  1: 300,
  2: 250,
  3: 200,
  4: 150,
  5: 100,
  6: 60,
}

function pickClosestByPerformance(guessGpu, candidates) {
  if (!Array.isArray(candidates) || candidates.length === 0) return null
  if (!guessGpu) return candidates[0]

  let best = candidates[0]
  let bestDiff = Math.abs(guessGpu.relativePerformance - best.relativePerformance)
  for (let i = 1; i < candidates.length; i += 1) {
    const diff = Math.abs(
      guessGpu.relativePerformance - candidates[i].relativePerformance
    )
    if (diff < bestDiff) {
      best = candidates[i]
      bestDiff = diff
    }
  }
  return best
}

// Per-brand target GPU used for input locking and Casual/Normal range hints
// (NVIDIA vs NVIDIA target, AMD vs AMD target, Intel vs Intel target).
export function findTargetGpuForGuess(guessGpu, targetSpecs) {
  if (!targetSpecs) return null
  const brand = guessGpu?.manufacturer
  const sameBrandList = Array.isArray(targetSpecs.gpus)
    ? targetSpecs.gpus.filter((g) => g.manufacturer === brand)
    : []

  if (sameBrandList.length > 0 && guessGpu) {
    return pickClosestByPerformance(guessGpu, sameBrandList)
  }

  if (brand && targetSpecs.byBrand?.[brand]) {
    return targetSpecs.byBrand[brand]
  }

  return targetSpecs.primaryGpu || targetSpecs.gpus?.[0] || null
}

// Original listed GPU used strictly for scoring:
// - If original explicit GPUs contain the guessed brand, use that original GPU.
// - Otherwise, if original explicit GPUs contain NVIDIA, compare against NVIDIA.
// - Otherwise, compare against the game's original explicit GPU.
export function findScoringGpuForGuess(guessGpu, targetSpecs) {
  if (!targetSpecs) return null
  const originals =
    Array.isArray(targetSpecs.explicitGpus) && targetSpecs.explicitGpus.length > 0
      ? targetSpecs.explicitGpus
      : targetSpecs.primaryGpu
        ? [targetSpecs.primaryGpu]
        : targetSpecs.gpus || []

  const brand = guessGpu?.manufacturer
  if (brand) {
    const sameBrandOriginals = originals.filter((g) => g.manufacturer === brand)
    if (sameBrandOriginals.length > 0) {
      return pickClosestByPerformance(guessGpu, sameBrandOriginals)
    }
  }

  const nvidiaOriginals = originals.filter((g) => g.manufacturer === 'NVIDIA')
  if (nvidiaOriginals.length > 0) {
    return pickClosestByPerformance(guessGpu, nvidiaOriginals)
  }

  return pickClosestByPerformance(guessGpu, originals) || targetSpecs.primaryGpu || null
}

export function evaluateGuessAccuracy({
  guessGpu,
  guessMemGb,
  guessStorageGb,
  targetSpecs,
}) {
  const closestGpu = findTargetGpuForGuess(guessGpu, targetSpecs)
  const gpuPerfDiff = Math.abs(
    guessGpu.relativePerformance - closestGpu.relativePerformance
  )
  const memDiff = Math.abs(guessMemGb - targetSpecs.memoryGb)
  const storageDiff = Math.abs(guessStorageGb - targetSpecs.storageGb)

  // Exact GPU matching: only count as correct / lock combobox when exact target GPU matches
  const gpuMatch = guessGpu.id === closestGpu.id

  // Exact RAM matching: do not count as correct or lock slider unless exact GB matches
  const memMatch = memDiff === 0

  // Exact storage matching: do not count as correct or lock slider unless exact GB matches
  const storageMatch = storageDiff === 0

  return {
    isCorrect: gpuMatch && memMatch && storageMatch,
    gpuMatch,
    memMatch,
    storageMatch,
    closestGpu,
    gpuPerfDiff: Math.round(gpuPerfDiff * 10) / 10,
    memDiff,
    storageDiff,
  }
}

export function calculateFinalRoundScore({
  guessGpu,
  guessMemGb,
  guessStorageGb,
  targetSpecs,
  finalPhase,
  roundTimeSeconds,
  isCorrect,
  priorStreakPhases,
}) {
  const { closestGpu, memDiff, storageDiff } = evaluateGuessAccuracy({
    guessGpu,
    guessMemGb,
    guessStorageGb,
    targetSpecs,
  })

  const scoringGpu = findScoringGpuForGuess(guessGpu, targetSpecs) || closestGpu
  const scoringGpuPerfDiff = Math.abs(
    guessGpu.relativePerformance - scoringGpu.relativePerformance
  )

  // 1. Hardware distance accuracy points (max 1000: 600 GPU + 200 RAM + 200 Disk)
  // GPU points are scored against the game's original listed GPU(s), not synthesized brand counterparts.
  const normGpuErr =
    guessGpu.id === scoringGpu.id
      ? 0
      : scoringGpuPerfDiff / Math.max(scoringGpu.relativePerformance, 15)
  const gpuPoints = Math.round(600 * Math.max(0, 1 - normGpuErr * 0.85))

  const normMemErr = memDiff / Math.max(targetSpecs.memoryGb, 4)
  const memPoints = Math.round(200 * Math.max(0, 1 - normMemErr * 0.85))

  const normStorageErr = storageDiff / Math.max(targetSpecs.storageGb, 8)
  const storagePoints = Math.round(200 * Math.max(0, 1 - normStorageErr * 0.85))

  const accuracyPoints = gpuPoints + memPoints + storagePoints

  // 2. Phase deduction: 50 pts per phase beyond Phase 1
  const phaseDeduction = (finalPhase - 1) * 50

  // 3. Relaxed per-round time deduction: 1 pt per second, capped at 120 pts per round
  const totalTimeSeconds = Math.max(0, Math.round(roundTimeSeconds * 10) / 10)
  const timeDeduction = Math.min(120, Math.floor(totalTimeSeconds))

  // 4. Streak bonus
  const updatedStreakPhases = isCorrect
    ? [...priorStreakPhases, finalPhase]
    : []

  let streakBonus = 0
  let streakBonusPhase = null

  if (updatedStreakPhases.length >= 3) {
    const lastThree = updatedStreakPhases.slice(-3)
    streakBonusPhase = Math.max(...lastThree)
    streakBonus = STREAK_BONUS_BY_PHASE[streakBonusPhase] || 60
  }

  const baseAfterPenalties = Math.max(
    0,
    accuracyPoints - phaseDeduction - timeDeduction
  )
  const roundScore = baseAfterPenalties + streakBonus

  return {
    roundScore,
    accuracyPoints,
    gpuPoints,
    memPoints,
    storagePoints,
    phaseDeduction,
    timeDeduction,
    totalTimeSeconds,
    streakBonus,
    streakBonusPhase,
    updatedStreakPhases,
    closestGpu,
    scoringGpu,
    gpuPerfDiff: Math.round(scoringGpuPerfDiff * 10) / 10,
    memDiff,
    storageDiff,
  }
}
