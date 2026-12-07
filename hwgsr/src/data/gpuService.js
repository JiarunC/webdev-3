// TechPowerUp GPU API integration + normalized relative performance index (RTX 3080 = 100.0).
// Restricted strictly to NVIDIA, AMD, and Intel desktop GPUs.
const TPU_CARDS_API = 'https://www.techpowerup.com/gpu-specs/api/v1/cards'

export const ALLOWED_GPU_BRANDS = ['NVIDIA', 'AMD', 'Intel']

const SUPPLEMENTAL_TPU_GPUS = [
  { manufacturer: 'Intel', name: 'HD Graphics 4000', vramGb: 1, releasedYear: 2012, relativePerformance: 1.8 },
  { manufacturer: 'Intel', name: 'HD Graphics 4600', vramGb: 1, releasedYear: 2013, relativePerformance: 2.6 },
  { manufacturer: 'Intel', name: 'UHD Graphics 630', vramGb: 1, releasedYear: 2017, relativePerformance: 3.8 },
  { manufacturer: 'Intel', name: 'UHD Graphics 770', vramGb: 1, releasedYear: 2021, relativePerformance: 5.8 },
  { manufacturer: 'Intel', name: 'Arc A310', vramGb: 4, releasedYear: 2022, relativePerformance: 11.2 },
  { manufacturer: 'Intel', name: 'Arc A380', vramGb: 6, releasedYear: 2022, relativePerformance: 20.4 },
  { manufacturer: 'Intel', name: 'Arc A580', vramGb: 8, releasedYear: 2023, relativePerformance: 45.2 },
  { manufacturer: 'Intel', name: 'Arc A750', vramGb: 8, releasedYear: 2022, relativePerformance: 50.8 },
  { manufacturer: 'Intel', name: 'Arc A770', vramGb: 16, releasedYear: 2022, relativePerformance: 55.4 },
  { manufacturer: 'Intel', name: 'Arc B570', vramGb: 10, releasedYear: 2025, relativePerformance: 54.2 },
  { manufacturer: 'Intel', name: 'Arc B580', vramGb: 12, releasedYear: 2024, relativePerformance: 62.4 },

  { manufacturer: 'NVIDIA', name: 'GeForce 8800 GT', vramGb: 0.5, releasedYear: 2007, relativePerformance: 3.9 },
  { manufacturer: 'NVIDIA', name: 'GeForce 8800 GTX', vramGb: 0.75, releasedYear: 2006, relativePerformance: 4.4 },
  { manufacturer: 'NVIDIA', name: 'GeForce 9800 GT', vramGb: 0.5, releasedYear: 2008, relativePerformance: 3.9 },
  { manufacturer: 'NVIDIA', name: 'GeForce 9800 GTX+', vramGb: 0.5, releasedYear: 2008, relativePerformance: 4.5 },
  { manufacturer: 'AMD', name: 'Radeon HD 4850', vramGb: 0.5, releasedYear: 2008, relativePerformance: 4.6 },
  { manufacturer: 'AMD', name: 'Radeon HD 4870', vramGb: 1, releasedYear: 2008, relativePerformance: 5.7 },
  { manufacturer: 'NVIDIA', name: 'GeForce GTS 250', vramGb: 1, releasedYear: 2009, relativePerformance: 4.5 },
  { manufacturer: 'NVIDIA', name: 'GeForce GTX 260', vramGb: 0.9, releasedYear: 2008, relativePerformance: 5.8 },
  { manufacturer: 'NVIDIA', name: 'GeForce GTX 275', vramGb: 0.9, releasedYear: 2009, relativePerformance: 6.9 },
  { manufacturer: 'NVIDIA', name: 'GeForce GTX 285', vramGb: 1, releasedYear: 2009, relativePerformance: 7.7 },
  { manufacturer: 'AMD', name: 'Radeon HD 5770', vramGb: 1, releasedYear: 2009, relativePerformance: 5.4 },
  { manufacturer: 'AMD', name: 'Radeon HD 5850', vramGb: 1, releasedYear: 2009, relativePerformance: 8.1 },
  { manufacturer: 'AMD', name: 'Radeon HD 5870', vramGb: 1, releasedYear: 2009, relativePerformance: 9.7 },
  { manufacturer: 'NVIDIA', name: 'GeForce GTS 450', vramGb: 1, releasedYear: 2010, relativePerformance: 5.2 },
  { manufacturer: 'NVIDIA', name: 'GeForce GTX 460', vramGb: 1, releasedYear: 2010, relativePerformance: 7.3 },
  { manufacturer: 'NVIDIA', name: 'GeForce GTX 470', vramGb: 1.25, releasedYear: 2010, relativePerformance: 9.2 },
  { manufacturer: 'NVIDIA', name: 'GeForce GTX 480', vramGb: 1.5, releasedYear: 2010, relativePerformance: 11.0 },
  { manufacturer: 'AMD', name: 'Radeon HD 6850', vramGb: 1, releasedYear: 2010, relativePerformance: 7.6 },
  { manufacturer: 'AMD', name: 'Radeon HD 6870', vramGb: 1, releasedYear: 2010, relativePerformance: 8.9 },
  { manufacturer: 'AMD', name: 'Radeon HD 6950', vramGb: 2, releasedYear: 2010, relativePerformance: 10.2 },
  { manufacturer: 'AMD', name: 'Radeon HD 6970', vramGb: 2, releasedYear: 2010, relativePerformance: 11.4 },
  { manufacturer: 'NVIDIA', name: 'GeForce GTX 550 Ti', vramGb: 1, releasedYear: 2011, relativePerformance: 5.6 },
  { manufacturer: 'NVIDIA', name: 'GeForce GTX 560', vramGb: 1, releasedYear: 2011, relativePerformance: 8.8 },
  { manufacturer: 'NVIDIA', name: 'GeForce GTX 560 Ti', vramGb: 1, releasedYear: 2011, relativePerformance: 9.9 },
  { manufacturer: 'NVIDIA', name: 'GeForce GTX 570', vramGb: 1.25, releasedYear: 2010, relativePerformance: 11.8 },
  { manufacturer: 'NVIDIA', name: 'GeForce GTX 580', vramGb: 1.5, releasedYear: 2010, relativePerformance: 13.7 },
  { manufacturer: 'AMD', name: 'Radeon HD 7750', vramGb: 1, releasedYear: 2012, relativePerformance: 5.1 },
  { manufacturer: 'AMD', name: 'Radeon HD 7770', vramGb: 1, releasedYear: 2012, relativePerformance: 6.7 },
  { manufacturer: 'AMD', name: 'Radeon HD 7850', vramGb: 2, releasedYear: 2012, relativePerformance: 10.9 },
  { manufacturer: 'AMD', name: 'Radeon HD 7870', vramGb: 2, releasedYear: 2012, relativePerformance: 13.2 },
  { manufacturer: 'AMD', name: 'Radeon HD 7950', vramGb: 3, releasedYear: 2012, relativePerformance: 14.8 },
  { manufacturer: 'AMD', name: 'Radeon HD 7970', vramGb: 3, releasedYear: 2012, relativePerformance: 16.6 },
  { manufacturer: 'NVIDIA', name: 'GeForce GTX 650', vramGb: 1, releasedYear: 2012, relativePerformance: 5.9 },
  { manufacturer: 'NVIDIA', name: 'GeForce GTX 650 Ti', vramGb: 2, releasedYear: 2012, relativePerformance: 8.4 },
  { manufacturer: 'NVIDIA', name: 'GeForce GTX 660', vramGb: 2, releasedYear: 2012, relativePerformance: 11.6 },
  { manufacturer: 'NVIDIA', name: 'GeForce GTX 660 Ti', vramGb: 2, releasedYear: 2012, relativePerformance: 14.1 },
  { manufacturer: 'NVIDIA', name: 'GeForce GTX 670', vramGb: 2, releasedYear: 2012, relativePerformance: 15.4 },
  { manufacturer: 'NVIDIA', name: 'GeForce GTX 680', vramGb: 2, releasedYear: 2012, relativePerformance: 16.8 },
  { manufacturer: 'NVIDIA', name: 'GeForce GTX 750', vramGb: 2, releasedYear: 2014, relativePerformance: 8.8 },
  { manufacturer: 'NVIDIA', name: 'GeForce GTX 750 Ti', vramGb: 2, releasedYear: 2014, relativePerformance: 10.4 },
  { manufacturer: 'NVIDIA', name: 'GeForce GTX 760', vramGb: 2, releasedYear: 2013, relativePerformance: 14.2 },
  { manufacturer: 'NVIDIA', name: 'GeForce GTX 770', vramGb: 2, releasedYear: 2013, relativePerformance: 17.6 },
  { manufacturer: 'NVIDIA', name: 'GeForce GTX 780', vramGb: 3, releasedYear: 2013, relativePerformance: 21.8 },
  { manufacturer: 'NVIDIA', name: 'GeForce GTX 780 Ti', vramGb: 3, releasedYear: 2013, relativePerformance: 25.9 },
  { manufacturer: 'AMD', name: 'Radeon R7 260X', vramGb: 2, releasedYear: 2013, relativePerformance: 8.9 },
  { manufacturer: 'AMD', name: 'Radeon R7 370', vramGb: 2, releasedYear: 2015, relativePerformance: 11.5 },
  { manufacturer: 'AMD', name: 'Radeon R9 270', vramGb: 2, releasedYear: 2013, relativePerformance: 13.4 },
  { manufacturer: 'AMD', name: 'Radeon R9 270X', vramGb: 2, releasedYear: 2013, relativePerformance: 14.5 },
  { manufacturer: 'AMD', name: 'Radeon R9 280', vramGb: 3, releasedYear: 2014, relativePerformance: 16.2 },
  { manufacturer: 'AMD', name: 'Radeon R9 280X', vramGb: 3, releasedYear: 2013, relativePerformance: 18.9 },
  { manufacturer: 'AMD', name: 'Radeon R9 290', vramGb: 4, releasedYear: 2013, relativePerformance: 23.4 },
  { manufacturer: 'AMD', name: 'Radeon R9 290X', vramGb: 4, releasedYear: 2013, relativePerformance: 25.2 },
  { manufacturer: 'AMD', name: 'Radeon R9 380', vramGb: 4, releasedYear: 2015, relativePerformance: 17.8 },
  { manufacturer: 'AMD', name: 'Radeon R9 390', vramGb: 8, releasedYear: 2015, relativePerformance: 25.8 },
  { manufacturer: 'NVIDIA', name: 'GeForce GTX 950', vramGb: 2, releasedYear: 2015, relativePerformance: 14.4 },
  { manufacturer: 'NVIDIA', name: 'GeForce GTX 960', vramGb: 4, releasedYear: 2015, relativePerformance: 17.2 },
  { manufacturer: 'NVIDIA', name: 'GeForce GTX 970', vramGb: 4, releasedYear: 2014, relativePerformance: 25.2 },
  { manufacturer: 'NVIDIA', name: 'GeForce GTX 980', vramGb: 4, releasedYear: 2014, relativePerformance: 29.0 },
  { manufacturer: 'NVIDIA', name: 'GeForce GTX 980 Ti', vramGb: 6, releasedYear: 2015, relativePerformance: 33.1 },
  { manufacturer: 'NVIDIA', name: 'GeForce GT 1030', vramGb: 2, releasedYear: 2017, relativePerformance: 7.4 },
  { manufacturer: 'NVIDIA', name: 'GeForce GTX 1050', vramGb: 2, releasedYear: 2016, relativePerformance: 13.8 },
  { manufacturer: 'NVIDIA', name: 'GeForce GTX 1050 Ti', vramGb: 4, releasedYear: 2016, relativePerformance: 16.7 },
  { manufacturer: 'NVIDIA', name: 'GeForce GTX 1060 3 GB', vramGb: 3, releasedYear: 2016, relativePerformance: 24.8 },
  { manufacturer: 'NVIDIA', name: 'GeForce GTX 1060 6 GB', vramGb: 6, releasedYear: 2016, relativePerformance: 27.4 },
  { manufacturer: 'NVIDIA', name: 'GeForce GTX 1070', vramGb: 8, releasedYear: 2016, relativePerformance: 38.2 },
  { manufacturer: 'NVIDIA', name: 'GeForce GTX 1070 Ti', vramGb: 8, releasedYear: 2017, relativePerformance: 44.1 },
  { manufacturer: 'NVIDIA', name: 'GeForce GTX 1080', vramGb: 8, releasedYear: 2016, relativePerformance: 46.8 },
  { manufacturer: 'NVIDIA', name: 'GeForce GTX 1080 Ti', vramGb: 11, releasedYear: 2017, relativePerformance: 55.5 },
  { manufacturer: 'AMD', name: 'Radeon RX 460', vramGb: 4, releasedYear: 2016, relativePerformance: 12.2 },
  { manufacturer: 'AMD', name: 'Radeon RX 470', vramGb: 4, releasedYear: 2016, relativePerformance: 23.6 },
  { manufacturer: 'AMD', name: 'Radeon RX 480', vramGb: 8, releasedYear: 2016, relativePerformance: 26.5 },
  { manufacturer: 'AMD', name: 'Radeon RX 550', vramGb: 4, releasedYear: 2017, relativePerformance: 8.3 },
  { manufacturer: 'AMD', name: 'Radeon RX 560', vramGb: 4, releasedYear: 2017, relativePerformance: 13.1 },
  { manufacturer: 'AMD', name: 'Radeon RX 570', vramGb: 4, releasedYear: 2017, relativePerformance: 24.8 },
  { manufacturer: 'AMD', name: 'Radeon RX 580', vramGb: 8, releasedYear: 2017, relativePerformance: 28.2 },
  { manufacturer: 'AMD', name: 'Radeon RX 590', vramGb: 8, releasedYear: 2018, relativePerformance: 31.2 },
  { manufacturer: 'AMD', name: 'Radeon RX Vega 56', vramGb: 8, releasedYear: 2017, relativePerformance: 39.2 },
  { manufacturer: 'AMD', name: 'Radeon RX Vega 64', vramGb: 8, releasedYear: 2017, relativePerformance: 43.9 },
  { manufacturer: 'NVIDIA', name: 'GeForce GTX 1650', vramGb: 4, releasedYear: 2019, relativePerformance: 21.6 },
  { manufacturer: 'NVIDIA', name: 'GeForce GTX 1650 SUPER', vramGb: 4, releasedYear: 2019, relativePerformance: 28.9 },
  { manufacturer: 'NVIDIA', name: 'GeForce GTX 1660', vramGb: 6, releasedYear: 2019, relativePerformance: 33.2 },
  { manufacturer: 'NVIDIA', name: 'GeForce GTX 1660 SUPER', vramGb: 6, releasedYear: 2019, relativePerformance: 37.8 },
  { manufacturer: 'NVIDIA', name: 'GeForce GTX 1660 Ti', vramGb: 6, releasedYear: 2019, relativePerformance: 38.4 },
  { manufacturer: 'NVIDIA', name: 'GeForce RTX 2060', vramGb: 6, releasedYear: 2019, relativePerformance: 45.6 },
  { manufacturer: 'NVIDIA', name: 'GeForce RTX 2060 SUPER', vramGb: 8, releasedYear: 2019, relativePerformance: 53.4 },
  { manufacturer: 'NVIDIA', name: 'GeForce RTX 2070', vramGb: 8, releasedYear: 2018, relativePerformance: 54.8 },
  { manufacturer: 'NVIDIA', name: 'GeForce RTX 2070 SUPER', vramGb: 8, releasedYear: 2019, relativePerformance: 62.8 },
  { manufacturer: 'NVIDIA', name: 'GeForce RTX 2080', vramGb: 8, releasedYear: 2018, relativePerformance: 60.3 },
  { manufacturer: 'NVIDIA', name: 'GeForce RTX 2080 SUPER', vramGb: 8, releasedYear: 2019, relativePerformance: 66.8 },
  { manufacturer: 'NVIDIA', name: 'GeForce RTX 2080 Ti', vramGb: 11, releasedYear: 2018, relativePerformance: 78.5 },
  { manufacturer: 'AMD', name: 'Radeon RX 5500 XT', vramGb: 8, releasedYear: 2019, relativePerformance: 29.4 },
  { manufacturer: 'AMD', name: 'Radeon RX 5600 XT', vramGb: 6, releasedYear: 2020, relativePerformance: 44.2 },
  { manufacturer: 'AMD', name: 'Radeon RX 5700', vramGb: 8, releasedYear: 2019, relativePerformance: 45.9 },
  { manufacturer: 'AMD', name: 'Radeon RX 5700 XT', vramGb: 8, releasedYear: 2019, relativePerformance: 50.3 },
  { manufacturer: 'NVIDIA', name: 'GeForce RTX 3050', vramGb: 8, releasedYear: 2022, relativePerformance: 42.8 },
  { manufacturer: 'NVIDIA', name: 'GeForce RTX 3060', vramGb: 12, releasedYear: 2021, relativePerformance: 54.9 },
  { manufacturer: 'NVIDIA', name: 'GeForce RTX 3060 Ti', vramGb: 8, releasedYear: 2020, relativePerformance: 70.2 },
  { manufacturer: 'NVIDIA', name: 'GeForce RTX 3070', vramGb: 8, releasedYear: 2020, relativePerformance: 79.1 },
  { manufacturer: 'NVIDIA', name: 'GeForce RTX 3070 Ti', vramGb: 8, releasedYear: 2021, relativePerformance: 85.2 },
  { manufacturer: 'NVIDIA', name: 'GeForce RTX 3080', vramGb: 10, releasedYear: 2020, relativePerformance: 100.0 },
  { manufacturer: 'NVIDIA', name: 'GeForce RTX 3080 Ti', vramGb: 12, releasedYear: 2021, relativePerformance: 110.8 },
  { manufacturer: 'NVIDIA', name: 'GeForce RTX 3090', vramGb: 24, releasedYear: 2020, relativePerformance: 112.5 },
  { manufacturer: 'AMD', name: 'Radeon RX 6500 XT', vramGb: 4, releasedYear: 2022, relativePerformance: 29.8 },
  { manufacturer: 'AMD', name: 'Radeon RX 6600', vramGb: 8, releasedYear: 2021, relativePerformance: 51.6 },
  { manufacturer: 'AMD', name: 'Radeon RX 6600 XT', vramGb: 8, releasedYear: 2021, relativePerformance: 59.2 },
  { manufacturer: 'AMD', name: 'Radeon RX 6650 XT', vramGb: 8, releasedYear: 2022, relativePerformance: 62.4 },
  { manufacturer: 'AMD', name: 'Radeon RX 6700 XT', vramGb: 12, releasedYear: 2021, relativePerformance: 73.8 },
  { manufacturer: 'AMD', name: 'Radeon RX 6750 XT', vramGb: 12, releasedYear: 2022, relativePerformance: 78.2 },
  { manufacturer: 'AMD', name: 'Radeon RX 6800', vramGb: 16, releasedYear: 2020, relativePerformance: 87.9 },
  { manufacturer: 'AMD', name: 'Radeon RX 6800 XT', vramGb: 16, releasedYear: 2020, relativePerformance: 101.4 },
  { manufacturer: 'AMD', name: 'Radeon RX 6900 XT', vramGb: 16, releasedYear: 2020, relativePerformance: 109.2 },
  { manufacturer: 'AMD', name: 'Radeon RX 6950 XT', vramGb: 16, releasedYear: 2022, relativePerformance: 116.5 },
  { manufacturer: 'NVIDIA', name: 'GeForce RTX 4060', vramGb: 8, releasedYear: 2023, relativePerformance: 62.5 },
  { manufacturer: 'NVIDIA', name: 'GeForce RTX 4060 Ti 8 GB', vramGb: 8, releasedYear: 2023, relativePerformance: 78.1 },
  { manufacturer: 'NVIDIA', name: 'GeForce RTX 4060 Ti 16 GB', vramGb: 16, releasedYear: 2023, relativePerformance: 75.1 },
  { manufacturer: 'NVIDIA', name: 'GeForce RTX 4070', vramGb: 12, releasedYear: 2023, relativePerformance: 102.6 },
  { manufacturer: 'NVIDIA', name: 'GeForce RTX 4070 SUPER', vramGb: 12, releasedYear: 2024, relativePerformance: 107.5 },
  { manufacturer: 'NVIDIA', name: 'GeForce RTX 4070 Ti', vramGb: 12, releasedYear: 2023, relativePerformance: 115.3 },
  { manufacturer: 'NVIDIA', name: 'GeForce RTX 4070 Ti SUPER', vramGb: 16, releasedYear: 2024, relativePerformance: 126.0 },
  { manufacturer: 'NVIDIA', name: 'GeForce RTX 4080', vramGb: 16, releasedYear: 2022, relativePerformance: 149.3 },
  { manufacturer: 'NVIDIA', name: 'GeForce RTX 4080 SUPER', vramGb: 16, releasedYear: 2024, relativePerformance: 150.6 },
  { manufacturer: 'NVIDIA', name: 'GeForce RTX 4090', vramGb: 24, releasedYear: 2022, relativePerformance: 195.2 },
  { manufacturer: 'AMD', name: 'Radeon RX 7600', vramGb: 8, releasedYear: 2023, relativePerformance: 58.9 },
  { manufacturer: 'AMD', name: 'Radeon RX 7600 XT', vramGb: 16, releasedYear: 2024, relativePerformance: 62.7 },
  { manufacturer: 'AMD', name: 'Radeon RX 7700 XT', vramGb: 12, releasedYear: 2023, relativePerformance: 87.4 },
  { manufacturer: 'AMD', name: 'Radeon RX 7800 XT', vramGb: 16, releasedYear: 2023, relativePerformance: 99.7 },
  { manufacturer: 'AMD', name: 'Radeon RX 7900 GRE', vramGb: 16, releasedYear: 2023, relativePerformance: 105.8 },
  { manufacturer: 'AMD', name: 'Radeon RX 7900 XT', vramGb: 20, releasedYear: 2022, relativePerformance: 128.5 },
  { manufacturer: 'AMD', name: 'Radeon RX 7900 XTX', vramGb: 24, releasedYear: 2022, relativePerformance: 149.2 },
  { manufacturer: 'NVIDIA', name: 'GeForce RTX 5050', vramGb: 8, releasedYear: 2025, relativePerformance: 60.8 },
  { manufacturer: 'NVIDIA', name: 'GeForce RTX 5060', vramGb: 8, releasedYear: 2025, relativePerformance: 76.9 },
  { manufacturer: 'NVIDIA', name: 'GeForce RTX 5060 Ti 8 GB', vramGb: 8, releasedYear: 2025, relativePerformance: 88.7 },
  { manufacturer: 'NVIDIA', name: 'GeForce RTX 5060 Ti 16 GB', vramGb: 16, releasedYear: 2025, relativePerformance: 89.3 },
  { manufacturer: 'NVIDIA', name: 'GeForce RTX 5070', vramGb: 12, releasedYear: 2025, relativePerformance: 114.2 },
  { manufacturer: 'NVIDIA', name: 'GeForce RTX 5070 Ti', vramGb: 16, releasedYear: 2025, relativePerformance: 147.1 },
  { manufacturer: 'NVIDIA', name: 'GeForce RTX 5080', vramGb: 16, releasedYear: 2025, relativePerformance: 168.6 },
  { manufacturer: 'NVIDIA', name: 'GeForce RTX 5090', vramGb: 32, releasedYear: 2025, relativePerformance: 255.9 },
  { manufacturer: 'AMD', name: 'Radeon RX 9060 XT 8 GB', vramGb: 8, releasedYear: 2025, relativePerformance: 80.0 },
  { manufacturer: 'AMD', name: 'Radeon RX 9060 XT 16 GB', vramGb: 16, releasedYear: 2025, relativePerformance: 84.8 },
  { manufacturer: 'AMD', name: 'Radeon RX 9070', vramGb: 16, releasedYear: 2025, relativePerformance: 125.9 },
  { manufacturer: 'AMD', name: 'Radeon RX 9070 XT', vramGb: 16, releasedYear: 2025, relativePerformance: 140.5 },
]

function normalizeKey(str) {
  return String(str || '')
    .toUpperCase()
    .replace(/[^A-Z0-9+]+/g, ' ')
    .trim()
}

function normalizeManufacturer(rawVendor) {
  const upper = String(rawVendor || '').trim().toUpperCase()
  if (upper === 'NVIDIA') return 'NVIDIA'
  if (upper === 'AMD' || upper === 'ATI') return 'AMD'
  if (upper === 'INTEL') return 'Intel'
  return null
}

function parseReleaseYear(releasedStr) {
  const m = String(releasedStr || '').match(/\b(19\d{2}|20\d{2})\b/)
  return m ? Number(m[1]) : 2020
}

function buildGpuObject(entry, indexFallback = 0) {
  const manufacturer = normalizeManufacturer(entry.manufacturer)
  if (!manufacturer) return null

  const fullName = entry.name.toUpperCase().startsWith(manufacturer.toUpperCase())
    ? entry.name
    : `${manufacturer} ${entry.name}`
  const shortModel = entry.name
    .replace(/^GeForce\s+/i, '')
    .replace(/^Radeon\s+/i, '')
    .trim()

  return {
    id:
      entry.id ||
      `gpu-${normalizeKey(entry.name).replace(/\s+/g, '-').toLowerCase()}-${indexFallback}`,
    manufacturer,
    name: entry.name,
    fullName,
    shortModel,
    vramGb: entry.vramGb,
    releasedYear: entry.releasedYear,
    relativePerformance: Number(entry.relativePerformance),
    source: entry.source || 'tpu-index',
  }
}

let cachedCatalog = null

export async function loadGpuCatalog() {
  if (cachedCatalog) return cachedCatalog

  const byKey = new Map()
  SUPPLEMENTAL_TPU_GPUS.forEach((item, idx) => {
    const gpu = buildGpuObject(item, idx)
    if (gpu) {
      byKey.set(normalizeKey(gpu.name), gpu)
    }
  })

  try {
    const res = await fetch(TPU_CARDS_API)
    if (res.ok) {
      const data = await res.json()
      if (Array.isArray(data?.results)) {
        for (const card of data.results) {
          const normBrand = normalizeManufacturer(card?.manufacturer)
          if (
            card &&
            !card._type &&
            normBrand &&
            !card.mobile &&
            !card.workstation &&
            !card.igp &&
            typeof card.relativePerformance?.score === 'number' &&
            card.relativePerformance.score > 0
          ) {
            const liveGpu = buildGpuObject({
              id: `tpu-${card.id}`,
              manufacturer: normBrand,
              name: card.name,
              vramGb: card.memSize
                ? Math.round((card.memSize / 1024) * 10) / 10
                : null,
              releasedYear: parseReleaseYear(card.released),
              relativePerformance: card.relativePerformance.score,
              source: 'tpu-live',
            })
            if (liveGpu) {
              byKey.set(normalizeKey(liveGpu.name), liveGpu)
            }
          }
        }
      }
    }
  } catch {
    // Fallback cleanly to built-in TechPowerUp relative performance index if offline.
  }

  const list = Array.from(byKey.values()).sort((a, b) => {
    if (b.releasedYear !== a.releasedYear) return b.releasedYear - a.releasedYear
    return b.relativePerformance - a.relativePerformance
  })

  cachedCatalog = list
  return list
}

export function normalizeSpecGpuText(text) {
  return String(text || '')
    .toUpperCase()
    .replace(/\b(GTX|RTX|GTS|GT|RX|HD|UHD)(\d)/g, '$1 $2')
    .replace(/(\d)(TI|SUPER|XT|XTX|GRE|GB|MB)\b/g, '$1 $2')
    .replace(/[^A-Z0-9+]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function matchGpusFromRequirementText(graphicsLine, gpuCatalog) {
  if (!graphicsLine || !Array.isArray(gpuCatalog) || gpuCatalog.length === 0) {
    return []
  }

  const normalizedLine = ` ${normalizeSpecGpuText(graphicsLine)} `

  const patterns = []
  for (const gpu of gpuCatalog) {
    const modelNorm = normalizeSpecGpuText(gpu.shortModel)
    patterns.push({ token: modelNorm, gpu })

    const withoutVram = modelNorm.replace(/\s+\d+\s+GB$/, '').trim()
    if (withoutVram !== modelNorm) {
      const isPreferredDefault =
        gpu.name.includes('1060 6 GB') ||
        gpu.name.includes('4060 Ti 8 GB') ||
        gpu.name.includes('5060 Ti 8 GB') ||
        gpu.name.includes('9060 XT 8 GB')
      if (isPreferredDefault) {
        patterns.push({ token: withoutVram, gpu })
      }
    }
  }

  patterns.sort((a, b) => b.token.length - a.token.length)

  let working = normalizedLine
  const matched = []
  const seenIds = new Set()

  for (const { token, gpu } of patterns) {
    if (!token || token.length < 4) continue
    const padded = ` ${token} `
    if (working.indexOf(padded) !== -1) {
      if (!seenIds.has(gpu.id)) {
        seenIds.add(gpu.id)
        matched.push(gpu)
      }
      working = working.replaceAll(padded, ' ')
    }
  }

  return matched
}

// Ensure every game has a target GPU for NVIDIA, AMD, and Intel.
// If a brand is missing from the game's listed specs, find its closest TPU performance counterpart.
export function buildBrandGpuCounterparts(explicitGpus, gpuCatalog) {
  if (!Array.isArray(explicitGpus) || explicitGpus.length === 0) return null

  const avgPerf =
    explicitGpus.reduce((sum, g) => sum + g.relativePerformance, 0) /
    explicitGpus.length

  const byBrand = {}
  const allTargets = []
  const seenIds = new Set()

  for (const brand of ALLOWED_GPU_BRANDS) {
    const listedForBrand = explicitGpus.filter((g) => g.manufacturer === brand)
    if (listedForBrand.length > 0) {
      byBrand[brand] = listedForBrand[0]
      for (const g of listedForBrand) {
        if (!seenIds.has(g.id)) {
          seenIds.add(g.id)
          allTargets.push(g)
        }
      }
    } else {
      const brandCandidates = gpuCatalog.filter((g) => g.manufacturer === brand)
      if (brandCandidates.length > 0) {
        let closest = brandCandidates[0]
        let minDiff = Math.abs(closest.relativePerformance - avgPerf)
        for (let i = 1; i < brandCandidates.length; i += 1) {
          const d = Math.abs(brandCandidates[i].relativePerformance - avgPerf)
          if (d < minDiff) {
            closest = brandCandidates[i]
            minDiff = d
          }
        }
        byBrand[brand] = closest
        if (!seenIds.has(closest.id)) {
          seenIds.add(closest.id)
          allTargets.push(closest)
        }
      }
    }
  }

  return {
    byBrand,
    allTargets,
    referencePerformance: Math.round(avgPerf * 10) / 10,
  }
}
