// Hardcoded Steam Storefront vertical library posters for the background grid.
export const STEAM_POSTER_URLS = [
  'https://cdn.akamai.steamstatic.com/steam/apps/220/library_600x900.jpg',
  'https://cdn.akamai.steamstatic.com/steam/apps/620/library_600x900.jpg',
  'https://cdn.akamai.steamstatic.com/steam/apps/730/library_600x900.jpg',
  'https://cdn.akamai.steamstatic.com/steam/apps/570/library_600x900.jpg',
  'https://cdn.akamai.steamstatic.com/steam/apps/105600/library_600x900.jpg',
  'https://cdn.akamai.steamstatic.com/steam/apps/292030/library_600x900.jpg',
  'https://cdn.akamai.steamstatic.com/steam/apps/379720/library_600x900.jpg',
  'https://cdn.akamai.steamstatic.com/steam/apps/413150/library_600x900.jpg',
  'https://cdn.akamai.steamstatic.com/steam/apps/367520/library_600x900.jpg',
  'https://cdn.akamai.steamstatic.com/steam/apps/264710/library_600x900.jpg',
  'https://cdn.akamai.steamstatic.com/steam/apps/504230/library_600x900.jpg',
  'https://cdn.akamai.steamstatic.com/steam/apps/1174180/library_600x900.jpg',
  'https://cdn.akamai.steamstatic.com/steam/apps/1091500/library_600x900.jpg',
  'https://cdn.akamai.steamstatic.com/steam/apps/1145360/library_600x900.jpg',
  'https://cdn.akamai.steamstatic.com/steam/apps/1245620/library_600x900.jpg',
  'https://cdn.akamai.steamstatic.com/steam/apps/1086940/library_600x900.jpg',
  'https://cdn.akamai.steamstatic.com/steam/apps/427520/library_600x900.jpg',
  'https://cdn.akamai.steamstatic.com/steam/apps/632470/library_600x900.jpg',
  'https://cdn.akamai.steamstatic.com/steam/apps/294100/library_600x900.jpg',
  'https://cdn.akamai.steamstatic.com/steam/apps/814380/library_600x900.jpg',
  'https://cdn.akamai.steamstatic.com/steam/apps/870780/library_600x900.jpg',
  'https://cdn.akamai.steamstatic.com/steam/apps/753640/library_600x900.jpg',
  'https://cdn.akamai.steamstatic.com/steam/apps/582010/library_600x900.jpg',
  'https://cdn.akamai.steamstatic.com/steam/apps/377160/library_600x900.jpg',
  'https://cdn.akamai.steamstatic.com/steam/apps/489830/library_600x900.jpg',
  'https://cdn.akamai.steamstatic.com/steam/apps/403640/library_600x900.jpg',
  'https://cdn.akamai.steamstatic.com/steam/apps/480490/library_600x900.jpg',
  'https://cdn.akamai.steamstatic.com/steam/apps/1237970/library_600x900.jpg',
  'https://cdn.akamai.steamstatic.com/steam/apps/1850570/library_600x900.jpg',
  'https://cdn.akamai.steamstatic.com/steam/apps/1888160/library_600x900.jpg',
  'https://cdn.akamai.steamstatic.com/steam/apps/883710/library_600x900.jpg',
  'https://cdn.akamai.steamstatic.com/steam/apps/1172470/library_600x900.jpg',
  'https://cdn.akamai.steamstatic.com/steam/apps/548430/library_600x900.jpg',
  'https://cdn.akamai.steamstatic.com/steam/apps/524220/library_600x900.jpg',
  'https://cdn.akamai.steamstatic.com/steam/apps/601150/library_600x900.jpg',
  'https://cdn.akamai.steamstatic.com/steam/apps/782330/library_600x900.jpg',
  'https://cdn.akamai.steamstatic.com/steam/apps/242760/library_600x900.jpg',
  'https://cdn.akamai.steamstatic.com/steam/apps/252950/library_600x900.jpg',
  'https://cdn.akamai.steamstatic.com/steam/apps/1097150/library_600x900.jpg',
  'https://cdn.akamai.steamstatic.com/steam/apps/552520/library_600x900.jpg',
]

export function preloadSteamPosters(urls = STEAM_POSTER_URLS) {
  return Promise.all(
    urls.map(
      (url) =>
        new Promise((resolve) => {
          const img = new Image()
          img.onload = () => resolve(url)
          img.onerror = () => resolve(null)
          img.src = url
        })
    )
  ).then((loaded) => loaded.filter(Boolean))
}
