const STREAK_BONUS_BY_PHASE = {
  1: 300,
  2: 250,
  3: 200,
  4: 150,
  5: 100,
  6: 60,
}

// Compare the user's guessed GPU against the target counterpart of the SAME brand
// (NVIDIA vs NVIDIA target, AMD vs AMD target, Intel vs Intel target).
export function findTargetGpuForGuess(guessGpu, targetSpecs) {
  if (!targetSpecs) return null
  const brand = guessGpu?.manufacturer
  const sameBrandList = Array.isArray(targetSpecs.gpus)
    ? targetSpecs.gpus.filter((g) => g.manufacturer === brand)
    : []

  if (sameBrandList.length > 0 && guessGpu) {
    let best = sameBrandList[0]
    let bestDiff = Math.abs(guessGpu.relativePerformance - best.relativePerformance)
    for (let i = 1; i < sameBrandList.length; i += 1) {
      const diff = Math.abs(
        guessGpu.relativePerformance - sameBrandList[i].relativePerformance
      )
      if (diff < bestDiff) {
        best = sameBrandList[i]
        bestDiff = diff
      }
    }
    return best
  }

  if (brand && targetSpecs.byBrand?.[brand]) {
    return targetSpecs.byBrand[brand]
  }

  return targetSpecs.primaryGpu || targetSpecs.gpus?.[0] || null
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

  // Tight GPU matching: exact brand counterpart OR within 9% (capped at 4.5 TPU pts)
  const gpuTolerance = Math.min(
    4.5,
    Math.max(1.2, closestGpu.relativePerformance * 0.09)
  )
  const gpuMatch =
    guessGpu.id === closestGpu.id || gpuPerfDiff <= gpuTolerance

  // Strict RAM matching: exact for <=12 GB, within 2 GB for >=16 GB
  const memTolerance = targetSpecs.memoryGb > 12 ? 2 : 0
  const memMatch = memDiff <= memTolerance

  // Storage matching: within 10% or 2 GB
  const storageTolerance = Math.max(2, Math.round(targetSpecs.storageGb * 0.1))
  const storageMatch = storageDiff <= storageTolerance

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
  const { closestGpu, gpuPerfDiff, memDiff, storageDiff } = evaluateGuessAccuracy({
    guessGpu,
    guessMemGb,
    guessStorageGb,
    targetSpecs,
  })

  // 1. Hardware distance accuracy points (max 1000: 600 GPU + 200 RAM + 200 Disk)
  const normGpuErr =
    guessGpu.id === closestGpu.id
      ? 0
      : gpuPerfDiff / Math.max(closestGpu.relativePerformance, 15)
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
    gpuPerfDiff,
    memDiff,
    storageDiff,
  }
}
