import { useEffect, useRef } from 'react'

const COL_WIDTH = 2
const MAX_GROUND_HEIGHT = 54
const MAX_ROOF_HEIGHT = 26
const MAX_NEIGHBOR_SLOPE = 0.85

function resampleHeightmap(oldMap, nextLength) {
  const nextMap = new Float32Array(nextLength)
  if (!oldMap || oldMap.length === 0 || nextLength === 0) return nextMap
  const ratio = oldMap.length / nextLength
  for (let i = 0; i < nextLength; i += 1) {
    const srcIdx = Math.min(oldMap.length - 1, Math.floor(i * ratio))
    nextMap[i] = oldMap[srcIdx]
  }
  return nextMap
}

function depositSnow(heightmap, centerCol, amount, maxCap) {
  const len = heightmap.length
  if (len === 0 || centerCol < 0 || centerCol >= len) return

  const weights = [0.22, 0.55, 1.0, 0.55, 0.22]
  for (let offset = -2; offset <= 2; offset += 1) {
    const idx = centerCol + offset
    if (idx >= 0 && idx < len) {
      const current = heightmap[idx]
      const headroom = Math.max(0.08, 1 - current / (maxCap * 1.08))
      heightmap[idx] = Math.min(
        maxCap,
        current + amount * weights[offset + 2] * headroom
      )
    }
  }

  const start = Math.max(1, centerCol - 10)
  const end = Math.min(len - 2, centerCol + 10)
  for (let pass = 0; pass < 2; pass += 1) {
    for (let i = start; i <= end; i += 1) {
      const diffLeft = heightmap[i] - heightmap[i - 1]
      if (diffLeft > MAX_NEIGHBOR_SLOPE) {
        const transfer = (diffLeft - MAX_NEIGHBOR_SLOPE) * 0.45
        heightmap[i] -= transfer
        heightmap[i - 1] = Math.min(maxCap, heightmap[i - 1] + transfer)
      }
      const diffRight = heightmap[i] - heightmap[i + 1]
      if (diffRight > MAX_NEIGHBOR_SLOPE) {
        const transfer = (diffRight - MAX_NEIGHBOR_SLOPE) * 0.45
        heightmap[i] -= transfer
        heightmap[i + 1] = Math.min(maxCap, heightmap[i + 1] + transfer)
      }
    }
  }
}

function smoothPass(heightmap) {
  const len = heightmap.length
  if (len < 3) return
  for (let i = 1; i < len - 1; i += 1) {
    const avgNeighbors = (heightmap[i - 1] + heightmap[i + 1]) * 0.5
    const diff = heightmap[i] - avgNeighbors
    if (Math.abs(diff) > MAX_NEIGHBOR_SLOPE) {
      const adjust = (diff - Math.sign(diff) * MAX_NEIGHBOR_SLOPE) * 0.35
      heightmap[i] -= adjust
      heightmap[i - 1] += adjust * 0.5
      heightmap[i + 1] += adjust * 0.5
    }
  }
  // Taper outer 3 columns slightly on edges so roof edges look natural
  heightmap[0] *= 0.88
  heightmap[len - 1] *= 0.88
}

function createFlake(width, height, initialScatter = false) {
  const depthRoll = Math.random()
  let tier = 0
  if (depthRoll > 0.62) tier = 2
  else if (depthRoll > 0.28) tier = 1

  const size = tier === 2 ? 4 : tier === 1 ? 3 : 2
  const speedY =
    tier === 2
      ? 78 + Math.random() * 40
      : tier === 1
        ? 56 + Math.random() * 28
        : 38 + Math.random() * 20

  return {
    x: Math.random() * width,
    y: initialScatter
      ? Math.random() * height
      : -6 - Math.random() * 36,
    size,
    tier,
    speedY,
    driftAmp: 10 + Math.random() * 18,
    driftFreq: 0.7 + Math.random() * 1.1,
    phase: Math.random() * Math.PI * 2,
    isCrystal: tier === 2 && Math.random() > 0.55,
    landsOnRoof: tier >= 1 && Math.random() < 0.72,
  }
}

export default function SnowCanvas({ shellRef }) {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return undefined
    const ctx = canvas.getContext('2d')
    if (!ctx) return undefined

    let viewportW = canvas.clientWidth || window.innerWidth
    let viewportH = canvas.clientHeight || window.innerHeight
    let dpr = Math.min(window.devicePixelRatio || 1, 2)

    let groundCols = Math.max(1, Math.ceil(viewportW / COL_WIDTH))
    let groundHeights = new Float32Array(groundCols)

    let roofCols = 0
    let roofHeights = new Float32Array(0)

    const syncCanvasSize = () => {
      viewportW = canvas.clientWidth || window.innerWidth
      viewportH = canvas.clientHeight || window.innerHeight
      dpr = Math.min(window.devicePixelRatio || 1, 2)

      canvas.width = Math.floor(viewportW * dpr)
      canvas.height = Math.floor(viewportH * dpr)

      const nextGroundCols = Math.max(1, Math.ceil(viewportW / COL_WIDTH))
      if (nextGroundCols !== groundCols) {
        groundHeights = resampleHeightmap(groundHeights, nextGroundCols)
        groundCols = nextGroundCols
      }
    }

    syncCanvasSize()

    const targetFlakeCount = Math.min(
      180,
      Math.max(55, Math.round(viewportW * 0.115))
    )
    const flakes = Array.from({ length: targetFlakeCount }, () =>
      createFlake(viewportW, viewportH, true)
    )

    let lastTime = performance.now()
    let elapsed = 0
    let smoothTick = 0
    let rafId = 0

    const resetFlakeToTop = (flake) => {
      const next = createFlake(viewportW, viewportH, false)
      flake.x = next.x
      flake.y = next.y
      flake.size = next.size
      flake.tier = next.tier
      flake.speedY = next.speedY
      flake.driftAmp = next.driftAmp
      flake.driftFreq = next.driftFreq
      flake.phase = next.phase
      flake.isCrystal = next.isCrystal
      flake.landsOnRoof = next.landsOnRoof
    }

    const renderFrame = (now) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000))
      lastTime = now
      elapsed += dt
      smoothTick += dt

      let shellRect = null
      if (shellRef?.current) {
        const rect = shellRef.current.getBoundingClientRect()
        if (rect.width > 20 && rect.height > 20) {
          shellRect = rect
          const desiredRoofCols = Math.max(1, Math.ceil(rect.width / COL_WIDTH))
          if (desiredRoofCols !== roofCols) {
            roofHeights = resampleHeightmap(roofHeights, desiredRoofCols)
            roofCols = desiredRoofCols
          }
        }
      }

      if (smoothTick >= 0.12) {
        smoothTick = 0
        smoothPass(groundHeights)
        if (roofHeights.length > 0) {
          smoothPass(roofHeights)
        }
        // Gentle settle near max capacity so fresh snow keeps sculpting forever
        for (let i = 0; i < groundHeights.length; i += 1) {
          if (groundHeights[i] > MAX_GROUND_HEIGHT * 0.75) {
            groundHeights[i] -= 0.04
          }
        }
        for (let i = 0; i < roofHeights.length; i += 1) {
          if (roofHeights[i] > MAX_ROOF_HEIGHT * 0.75) {
            roofHeights[i] -= 0.03
          }
        }
      }

      const windBreeze = Math.sin(elapsed * 0.35) * 12

      for (let i = 0; i < flakes.length; i += 1) {
        const f = flakes[i]
        const prevY = f.y
        const sway =
          Math.sin(elapsed * f.driftFreq + f.phase) * f.driftAmp + windBreeze
        f.x += sway * dt
        f.y += f.speedY * dt

        if (f.x < -8) f.x += viewportW + 16
        else if (f.x > viewportW + 8) f.x -= viewportW + 16

        let deposited = false

        // 1. Check collision with top border roof of .queue-shell
        if (
          f.landsOnRoof &&
          shellRect &&
          shellRect.top > 4 &&
          shellRect.top < viewportH - 12 &&
          f.x >= shellRect.left &&
          f.x <= shellRect.right
        ) {
          const rCol = Math.min(
            roofCols - 1,
            Math.max(0, Math.floor((f.x - shellRect.left) / COL_WIDTH))
          )
          const currentRoofH = Math.min(
            roofHeights[rCol],
            Math.max(0, shellRect.top - 2)
          )
          const roofSurfaceY = shellRect.top - currentRoofH

          if (prevY <= roofSurfaceY + 4 && f.y >= roofSurfaceY) {
            const effectiveRoofCap = Math.min(
              MAX_ROOF_HEIGHT,
              Math.max(4, shellRect.top - 2)
            )
            const depositAmt = f.size === 4 ? 1.55 : 1.15
            depositSnow(roofHeights, rCol, depositAmt, effectiveRoofCap)
            resetFlakeToTop(f)
            deposited = true
          }
        }

        // 2. Check collision with bottom edge of viewport
        if (!deposited) {
          const gCol = Math.min(
            groundCols - 1,
            Math.max(0, Math.floor(f.x / COL_WIDTH))
          )
          const groundSurfaceY = viewportH - groundHeights[gCol]
          if (f.y >= groundSurfaceY) {
            const depositAmt = f.size === 4 ? 1.65 : f.size === 3 ? 1.25 : 0.85
            depositSnow(groundHeights, gCol, depositAmt, MAX_GROUND_HEIGHT)
            resetFlakeToTop(f)
          }
        }
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, viewportW, viewportH)

      // Draw falling crisp unrounded pixel flakes by depth tier
      for (let tier = 0; tier <= 2; tier += 1) {
        if (tier === 0) ctx.fillStyle = 'rgba(216, 236, 250, 0.42)'
        else if (tier === 1) ctx.fillStyle = 'rgba(236, 247, 255, 0.72)'
        else ctx.fillStyle = 'rgba(255, 255, 255, 0.94)'

        for (let i = 0; i < flakes.length; i += 1) {
          const f = flakes[i]
          if (f.tier !== tier) continue
          const px = Math.round(f.x)
          const py = Math.round(f.y)
          if (f.isCrystal) {
            ctx.fillRect(px + 1, py, 2, 4)
            ctx.fillRect(px, py + 1, 4, 2)
          } else {
            ctx.fillRect(px, py, f.size, f.size)
          }
        }
      }

      // Draw accumulated snowbank on top roof of .queue-shell
      if (
        shellRect &&
        shellRect.top > 2 &&
        shellRect.top < viewportH &&
        roofHeights.length > 0
      ) {
        const baseLeft = Math.round(shellRect.left)
        const baseTop = Math.round(shellRect.top)

        ctx.fillStyle = '#d4eaf7'
        for (let c = 0; c < roofHeights.length; c += 1) {
          const h = Math.min(
            Math.round(roofHeights[c]),
            Math.max(0, baseTop)
          )
          if (h <= 0) continue
          const x = baseLeft + c * COL_WIDTH
          ctx.fillRect(x, baseTop - h, COL_WIDTH, h)
        }

        ctx.fillStyle = '#ffffff'
        for (let c = 0; c < roofHeights.length; c += 1) {
          const h = Math.min(
            Math.round(roofHeights[c]),
            Math.max(0, baseTop)
          )
          if (h <= 0) continue
          const crustH = Math.min(3, h)
          const x = baseLeft + c * COL_WIDTH
          ctx.fillRect(x, baseTop - h, COL_WIDTH, crustH)
        }
      }

      // Draw accumulated snowbank along bottom of viewport
      ctx.fillStyle = '#d4eaf7'
      for (let c = 0; c < groundHeights.length; c += 1) {
        const h = Math.round(groundHeights[c])
        if (h <= 0) continue
        ctx.fillRect(c * COL_WIDTH, viewportH - h, COL_WIDTH, h)
      }

      ctx.fillStyle = '#ffffff'
      for (let c = 0; c < groundHeights.length; c += 1) {
        const h = Math.round(groundHeights[c])
        if (h <= 0) continue
        const crustH = Math.min(3, h)
        ctx.fillRect(c * COL_WIDTH, viewportH - h, COL_WIDTH, crustH)
      }

      rafId = window.requestAnimationFrame(renderFrame)
    }

    rafId = window.requestAnimationFrame(renderFrame)
    window.addEventListener('resize', syncCanvasSize)
    const vv = window.visualViewport
    if (vv) {
      vv.addEventListener('resize', syncCanvasSize)
    }

    return () => {
      window.cancelAnimationFrame(rafId)
      window.removeEventListener('resize', syncCanvasSize)
      if (vv) {
        vv.removeEventListener('resize', syncCanvasSize)
      }
    }
  }, [shellRef])

  return <canvas ref={canvasRef} className="snow-canvas" aria-hidden="true" />
}
