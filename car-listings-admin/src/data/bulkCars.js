const MODELS = {
  Toyota: ['Corolla', 'Camry', 'RAV4', 'Hilux', 'Yaris'],
  Nissan: ['Sunny', 'Altima', 'Patrol', 'X-Trail', 'Kicks'],
  Honda: ['Civic', 'Accord', 'CR-V', 'Jazz', 'Pilot'],
  Hyundai: ['Elantra', 'Tucson', 'i10', 'Sonata', 'Creta'],
  Kia: ['Sportage', 'Sorento', 'Picanto', 'Seltos', 'Rio'],
  Mazda: ['Mazda 2', 'Mazda 3', 'CX-5', 'CX-30', 'CX-9'],
}
const MAKES = Object.keys(MODELS)
const BODIES = ['Sedan', 'SUV', 'Hatchback']
const LOCATIONS = ['Dubai', 'Sharjah', 'Abu Dhabi', 'Ajman', 'Ras Al Khaimah', 'Fujairah']

function seededRandom(seed) {
  let state = seed
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296
    return state / 4294967296
  }
}

export function listedAt(id) {
  return new Date(Date.UTC(2026, 11, 15, 8) - id * 3_600_000).toISOString()
}

export function makeBulkCars(fromId, count) {
  const random = seededRandom(14)
  const pick = (list) => list[Math.floor(random() * list.length)]
  const between = (min, max) => min + Math.floor(random() * (max - min + 1))

  return Array.from({ length: count }, (_, index) => {
    const n = fromId + index
    const make = MAKES[n % MAKES.length]
    const year = between(2012, 2024)
    return {
      id: n,
      title: `${year} ${make} ${pick(MODELS[make])}`,
      make,
      body: pick(BODIES),
      km: between(5, 250) * 1000,
      price: between(15, 400) * 500,
      location: pick(LOCATIONS),
      vin: `BULK${String(n).padStart(13, '0')}`,
      created_at: listedAt(n),
    }
  })
}
