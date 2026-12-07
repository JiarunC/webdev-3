import { useEffect, useState } from 'react'
import { preloadSteamPosters, STEAM_POSTER_URLS } from '../data/steamPosters.js'

const GRID_TILE_COUNT = 96

function createInitialTiles(urls) {
  return Array.from({ length: GRID_TILE_COUNT }, (_, idx) => ({
    id: idx,
    url: urls[idx % urls.length] || '',
    visible: idx % 5 === 0 || idx % 9 === 0,
  }))
}

export default function PosterGridBackground() {
  const [posterPool, setPosterPool] = useState(STEAM_POSTER_URLS)
  const [tiles, setTiles] = useState(() => createInitialTiles(STEAM_POSTER_URLS))

  useEffect(() => {
    let active = true
    preloadSteamPosters(STEAM_POSTER_URLS).then((validUrls) => {
      if (active && validUrls.length > 0) {
        setPosterPool(validUrls)
      }
    })
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (posterPool.length === 0) return undefined

    const intervalId = window.setInterval(() => {
      setTiles((prev) => {
        const next = [...prev]
        // Toggle 2 random tiles per tick for organic sparse fading
        for (let step = 0; step < 2; step += 1) {
          const idx = Math.floor(Math.random() * next.length)
          const tile = next[idx]
          if (tile.visible) {
            next[idx] = { ...tile, visible: false }
          } else {
            const randomUrl =
              posterPool[Math.floor(Math.random() * posterPool.length)]
            next[idx] = {
              ...tile,
              url: randomUrl,
              visible: true,
            }
          }
        }
        return next
      })
    }, 650)

    return () => window.clearInterval(intervalId)
  }, [posterPool])

  return (
    <div className="poster-grid-bg" aria-hidden="true">
      {tiles.map((tile) => (
        <div key={tile.id} className="poster-grid-cell">
          {tile.url && (
            <img
              src={tile.url}
              alt=""
              className={
                tile.visible
                  ? 'poster-grid-img poster-grid-img--visible'
                  : 'poster-grid-img'
              }
            />
          )}
        </div>
      ))}
    </div>
  )
}
