import { indianStates } from './india-data'
import { CATEGORIES_DATA } from './categories-data'

export interface ParsedQuery {
  keyword: string        // remaining text after extraction
  category: string | null
  state: string | null
  city: string | null
  minPrice: number | null
  maxPrice: number | null
}

// ─── Category keyword map ───────────────────────────────────────────────────
const CATEGORY_KEYWORDS: Record<string, string[]> = {
  'Real Estate':        ['flat', 'flats', 'apartment', 'apartments', 'house', 'houses', 'villa', 'villas',
                         'room', 'rooms', 'plot', 'plots', 'office', 'shop', 'commercial', 'property',
                         'properties', 'pg', 'hostel', 'bungalow', 'land', 'rent', 'studio'],
  'Vehicles':           ['car', 'cars', 'vehicle', 'vehicles', 'suv', 'sedan', 'hatchback', 'truck',
                         'lorry', 'jeep', 'van', 'tempo', 'swift', 'innova', 'fortuner', 'maruti', 'honda car'],
  'Bikes & Scooters':   ['bike', 'bikes', 'scooter', 'scooty', 'motorcycle', 'motorcycles', 'moped',
                         'activa', 'pulsar', 'royal enfield', 'bullet', 'splendor', 'bajaj', 'yamaha', 'ktm', 'bicycle', 'cycle'],
  'Mobiles':            ['mobile', 'mobiles', 'phone', 'phones', 'smartphone', 'smartphones',
                         'iphone', 'samsung', 'oneplus', 'redmi', 'realme', 'vivo', 'oppo', 'tablet', 'tablets'],
  'Jobs':               ['job', 'jobs', 'vacancy', 'vacancies', 'hiring', 'career',
                         'employment', 'intern', 'internship', 'fresher', 'opening', 'openings', 'recruitment'],
  'Electronics':        ['laptop', 'laptops', 'computer', 'computers', 'pc', 'television',
                         'monitor', 'printer', 'camera', 'dslr', 'projector', 'macbook', 'headphone', 'speaker'],
  'Home Appliances':    ['fridge', 'refrigerator', 'washing machine', 'air conditioner',
                         'microwave', 'geyser', 'cooler', 'oven', 'dishwasher', 'appliance', 'appliances'],
  'Services':           ['service', 'services', 'repair', 'cleaning', 'plumber', 'electrician',
                         'carpenter', 'painter', 'pest control', 'packers', 'movers', 'driver', 'cook', 'maid'],
  'Fashion':            ['clothes', 'clothing', 'shirt', 'pant', 'saree', 'kurta', 'dress',
                         'jeans', 'jacket', 'shoes', 'footwear', 'apparel'],
  'Furniture':          ['furniture', 'sofa', 'bed', 'table', 'chair', 'wardrobe', 'almirah',
                         'dining', 'cupboard', 'shelf', 'rack'],
  'Pets':               ['dog', 'cat', 'puppy', 'kitten', 'pet', 'pets', 'parrot', 'bird', 'fish', 'rabbit'],
  'Education':          ['tuition', 'coaching', 'course', 'courses', 'class', 'classes',
                         'training', 'tutor', 'tutoring', 'institute'],
  'Books & Hobbies':    ['book', 'books', 'textbook', 'novel', 'hobby', 'hobbies', 'craft'],
  'Business':           ['business', 'franchise', 'startup', 'godown'],
  'Agriculture & Farming': ['tractor', 'farming', 'seeds', 'crop', 'agriculture'],
  'Sports & Fitness':   ['gym', 'fitness', 'cricket', 'football', 'badminton', 'treadmill', 'dumbbell'],
  'Musical Instruments': ['guitar', 'keyboard instrument', 'drum', 'piano', 'violin', 'flute', 'harmonium'],
  'Kids & Toys':        ['toy', 'toys', 'baby', 'stroller', 'pram', 'cradle'],
  'Health & Beauty':    ['salon', 'spa', 'cosmetics', 'skincare'],
}

// Build flat pairs sorted longest-first to avoid partial matches
const KEYWORD_PAIRS: [string, string][] = []
for (const [category, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
  for (const kw of keywords) {
    KEYWORD_PAIRS.push([kw, category])
  }
}
KEYWORD_PAIRS.sort((a, b) => b[0].length - a[0].length)

// Common city-name aliases → canonical city name
const CITY_ALIASES: Record<string, string> = {
  'bangalore':  'Bengaluru',
  'bombay':     'Mumbai',
  'calcutta':   'Kolkata',
  'madras':     'Chennai',
  'trivandrum': 'Thiruvananthapuram',
  'allahabad':  'Prayagraj',
  'benares':    'Varanasi',
  'banaras':    'Varanasi',
  'poona':      'Pune',
  'gurgaon':    'Gurugram',
  'vizag':      'Visakhapatnam',
  'cochin':     'Kochi',
  'new delhi':  'Delhi',
}

// Build city → state lookup
interface LocationEntry { city: string; state: string }
const ALL_LOCATIONS: LocationEntry[] = []

for (const state of indianStates) {
  for (const district of state.districts) {
    for (const city of district.cities) {
      ALL_LOCATIONS.push({ city, state: state.name })
    }
  }
}

// ─── Price parser ───────────────────────────────────────────────────────────
function parsePrice(str: string): number {
  const s = str.toLowerCase().replace(/,/g, '').trim()
  const lakhMatch = s.match(/^(\d+(?:\.\d+)?)\s*(?:lakh|lac|l)$/)
  if (lakhMatch) return Math.round(parseFloat(lakhMatch[1]) * 100000)
  const kMatch = s.match(/^(\d+(?:\.\d+)?)\s*k$/)
  if (kMatch) return Math.round(parseFloat(kMatch[1]) * 1000)
  const numMatch = s.match(/^(\d+(?:\.\d+)?)$/)
  if (numMatch) return parseFloat(numMatch[1])
  return NaN
}

// ─── Resolve location string → { city, state } ─────────────────────────────
function resolveLocation(candidate: string): { city: string | null; state: string | null } {
  const lower = candidate.toLowerCase().trim()

  // Check alias map
  const alias = CITY_ALIASES[lower]
  const lookupName = alias ? alias.toLowerCase() : lower

  // State match
  const stateMatch = indianStates.find(s => {
    const sLower = s.name.toLowerCase()
    return sLower === lookupName || sLower.startsWith(lookupName) || lookupName.startsWith(sLower.split(' ')[0])
  })
  if (stateMatch) return { city: null, state: stateMatch.name }

  // City match (exact then prefix)
  const exactCity = ALL_LOCATIONS.find(l => l.city.toLowerCase() === lookupName)
  if (exactCity) return { city: exactCity.city, state: exactCity.state }

  const prefixCity = ALL_LOCATIONS.find(l =>
    l.city.toLowerCase().startsWith(lookupName) || lookupName.startsWith(l.city.toLowerCase())
  )
  if (prefixCity) return { city: prefixCity.city, state: prefixCity.state }

  return { city: null, state: null }
}

// ─── Main exported parser ───────────────────────────────────────────────────
export function parseNaturalQuery(raw: string): ParsedQuery {
  let text = raw.trim()
  let category: string | null = null
  let state: string | null = null
  let city: string | null = null
  let minPrice: number | null = null
  let maxPrice: number | null = null

  const lower = () => text.toLowerCase()

  // 1. Extract price: "between X and Y"
  const betweenMatch = lower().match(/\bbetween\s+([\d.,]+\s*(?:lakh|lac|l|k)?)\s+(?:and|to|-)\s+([\d.,]+\s*(?:lakh|lac|l|k)?)\b/)
  if (betweenMatch) {
    const p1 = parsePrice(betweenMatch[1])
    const p2 = parsePrice(betweenMatch[2])
    if (!isNaN(p1) && !isNaN(p2)) {
      minPrice = Math.min(p1, p2)
      maxPrice = Math.max(p1, p2)
      text = text.replace(new RegExp(betweenMatch[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'), '').trim()
    }
  }

  // "under/below/less than/upto X" → maxPrice
  const underMatch = lower().match(/\b(?:under|below|less\s+than|upto|up\s+to|within|max|maximum)\s+([\d.,]+\s*(?:lakh|lac|l|k)?)\b/)
  if (underMatch && maxPrice === null) {
    const parsed = parsePrice(underMatch[1])
    if (!isNaN(parsed)) {
      maxPrice = parsed
      text = text.replace(new RegExp(underMatch[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'), '').trim()
    }
  }

  // "above/over/more than X" → minPrice
  const aboveMatch = lower().match(/\b(?:above|over|more\s+than|min|minimum|starting\s+from)\s+([\d.,]+\s*(?:lakh|lac|l|k)?)\b/)
  if (aboveMatch && minPrice === null) {
    const parsed = parsePrice(aboveMatch[1])
    if (!isNaN(parsed)) {
      minPrice = parsed
      text = text.replace(new RegExp(aboveMatch[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'), '').trim()
    }
  }

  // 2. Extract location: "in <location>" — try up to 3 words
  const inRegex = /\bin\s+([A-Za-z][A-Za-z\s]{1,29}?)(?=\s*$|\s+(?:under|below|above|between|less|more|from|upto|up|min|max|starting))/i
  const inMatch2 = text.match(inRegex) || text.match(/\bin\s+([A-Za-z][A-Za-z\s]{1,29}?)$/i)
  if (inMatch2) {
    const candidate = inMatch2[1].trim()
    const resolved = resolveLocation(candidate)
    if (resolved.city || resolved.state) {
      city = resolved.city
      state = resolved.state
      text = text.replace(new RegExp(`\\bin\\s+${candidate.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'i'), '').trim()
    } else {
      // Try just the first word of candidate
      const firstWord = candidate.split(' ')[0]
      const resolved2 = resolveLocation(firstWord)
      if (resolved2.city || resolved2.state) {
        city = resolved2.city
        state = resolved2.state
        text = text.replace(new RegExp(`\\bin\\s+${firstWord}`, 'i'), '').trim()
      }
    }
  }

  // 3. Extract category
  const remainingLower = text.toLowerCase()
  for (const [kw, cat] of KEYWORD_PAIRS) {
    const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const regex = new RegExp(`\\b${escaped}\\b`, 'i')
    if (regex.test(remainingLower)) {
      category = cat
      text = text.replace(regex, '').trim()
      break
    }
  }

  // Also check direct CATEGORIES_DATA name match
  if (!category) {
    for (const cat of CATEGORIES_DATA) {
      if (text.toLowerCase().includes(cat.name.toLowerCase())) {
        category = cat.name
        text = text.replace(new RegExp(cat.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'), '').trim()
        break
      }
    }
  }

  // Clean up
  const keyword = text.replace(/\s{2,}/g, ' ').replace(/^[\s,.-]+|[\s,.-]+$/g, '').trim()

  return { keyword, category, state, city, minPrice, maxPrice }
}
