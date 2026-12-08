import { describe, expect, it } from 'vitest'
import {
  PROPERTY_TYPES,
  compareListings,
  formatAed,
  scoreLead,
  searchListings,
  type Listing,
  type LeadProfile,
} from '../src/listings'

const CATALOG: Listing[] = [
  { id: 'DM-101', dealType: 'sale', propertyType: 'apartment', price: 1_850_000, bedrooms: 2, bathrooms: 3, areaSqft: 1_340, location: 'Dubai Marina' },
  { id: 'DM-102', dealType: 'rent', propertyType: 'apartment', price: 155_000, bedrooms: 2, bathrooms: 2, areaSqft: 1_180, location: 'Dubai Marina' },
  { id: 'PG-201', dealType: 'sale', propertyType: 'villa', price: 6_200_000, bedrooms: 4, bathrooms: 5, areaSqft: 4_900, location: 'Palm Jumeirah' },
  { id: 'BL-301', dealType: 'sale', propertyType: 'apartment', price: 920_000, bedrooms: 1, bathrooms: 1, areaSqft: 720, location: 'Business Bay' },
  { id: 'AL-402', dealType: 'rent', propertyType: 'apartment', price: 98_000, bedrooms: 1, bathrooms: 1, areaSqft: 640, location: 'Al Barsha' },
]

describe('formatAed', () => {
  it('formats a full and a short price', () => {
    const { full, short } = formatAed(1_850_000)
    expect(full).toBe('AED 1,850,000')
    expect(short).toBe('AED 1.85M')
  })

  it('handles small amounts and garbage input', () => {
    expect(formatAed(0).full).toBe('AED 0')
    expect(formatAed(Number.NaN).full).toBe('AED 0')
    expect(formatAed(Number.POSITIVE_INFINITY).short).toBe('AED 0')
  })
})

describe('searchListings', () => {
  it('filters by deal type and budget, cheapest first', () => {
    const found = searchListings(CATALOG, { dealType: 'sale', maxPrice: 2_000_000 })
    expect(found.map((l) => l.id)).toEqual(['BL-301', 'DM-101'])
  })

  it('filters by location and bedrooms', () => {
    const found = searchListings(CATALOG, { location: 'dubai marina', minBedrooms: 2 })
    expect(found.map((l) => l.id)).toEqual(['DM-102', 'DM-101'])
  })

  it('respects maxResults and never mutates the input', () => {
    const before = CATALOG.map((l) => l.id)
    const found = searchListings(CATALOG, { dealType: 'sale', maxResults: 1 })
    expect(found).toHaveLength(1)
    expect(CATALOG.map((l) => l.id)).toEqual(before)
  })
})

describe('compareListings', () => {
  it('returns up to four requested listings in catalog order', () => {
    const picked = compareListings(CATALOG, ['PG-201', 'DM-101'])
    expect(picked.map((l) => l.id)).toEqual(['DM-101', 'PG-201'])
  })

  it('ignores unknown ids silently', () => {
    expect(compareListings(CATALOG, ['nope'])).toHaveLength(0)
  })
})

describe('scoreLead', () => {
  const base: LeadProfile = { intent: 'sale' }

  it('marks a ready, top-budget buyer as priority', () => {
    const result = scoreLead({ ...base, budgetMax: 6_500_000, timelineMonths: 2, readyForVisit: true })
    expect(result.score).toBeGreaterThanOrEqual(70)
    expect(result.label).toBe('priority')
    expect(result.reasons.length).toBeGreaterThan(0)
  })

  it('never exceeds 100 and downgrades a shy renter', () => {
    const hot = scoreLead({ ...base, budgetMax: 50_000_000, timelineMonths: 1, readyForVisit: true })
    expect(hot.score).toBeGreaterThanOrEqual(90)
    expect(hot.score).toBeLessThanOrEqual(100)

    const cold = scoreLead({ intent: 'rent' })
    expect(cold.score).toBe(10)
    expect(cold.label).toBe('unqualified')
  })

  it('gives a small bonus when the catalog has matches', () => {
    const withMatches = scoreLead({ intent: 'sale', budgetMax: 2_000_000 }, CATALOG)
    const without = scoreLead({ intent: 'sale', budgetMax: 2_000_000 })
    expect(withMatches.score).toBeGreaterThan(without.score)
  })
})

describe('constants', () => {
  it('exposes a known property type list', () => {
    expect(PROPERTY_TYPES).toContain('apartment')
    expect(PROPERTY_TYPES).toContain('villa')
  })
})
