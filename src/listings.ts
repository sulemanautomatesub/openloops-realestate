/**
 * Pure, framework-free domain logic for a real-estate concierge.
 * Kept deliberately outside of `openloops` so every rule is unit-testable
 * without a database, a model or an API key.
 */

export type PropertyType = 'apartment' | 'villa' | 'townhouse' | 'penthouse' | 'office'

export const PROPERTY_TYPES: PropertyType[] = ['apartment', 'villa', 'townhouse', 'penthouse', 'office']

export type DealType = 'sale' | 'rent'

export interface Listing {
  id: string
  dealType: DealType
  propertyType: PropertyType
  /** Price in AED at the listing's scale (sale: AED total; rent: AED / year). */
  price: number
  bedrooms: number
  bathrooms: number
  /** Built-up area in square feet. */
  areaSqft: number
  location: string
}

export interface SearchCriteria {
  dealType?: DealType
  propertyType?: PropertyType
  maxPrice?: number
  minBedrooms?: number
  maxBedrooms?: number
  location?: string
  maxResults?: number
}

export interface LeadProfile {
  intent: DealType
  budgetMin?: number
  budgetMax?: number
  timelineMonths?: number
  preferredLocations?: string[]
  preferredBedrooms?: number
  propertyType?: PropertyType
  readyForVisit?: boolean
  contactPreference?: 'whatsapp' | 'email' | 'call'
}

/** Formats an AED amount as both a full and a short price string. */
export function formatAed(amount: number): { full: string; short: string } {
  const value = Number.isFinite(amount) ? Math.round(amount) : 0
  const full = `AED ${value.toLocaleString('en-US')}`
  let short = full
  if (Math.abs(value) >= 100_000_000) short = `AED ${(value / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`
  else if (Math.abs(value) >= 100_000) short = `AED ${(value / 1_000_000).toFixed(2)}M`
  return { full, short }
}

/** Filters a catalog by the user's criteria, cheapest first. Never mutates input. */
export function searchListings(catalog: Listing[], criteria: SearchCriteria): Listing[] {
  const maxResults = Math.max(0, Math.floor(criteria.maxResults ?? 10))
  const matched = catalog
    .filter((l) => {
      if (criteria.dealType && l.dealType !== criteria.dealType) return false
      if (criteria.propertyType && l.propertyType !== criteria.propertyType) return false
      if (criteria.maxPrice != null && l.price > criteria.maxPrice) return false
      if (criteria.minBedrooms != null && l.bedrooms < criteria.minBedrooms) return false
      if (criteria.maxBedrooms != null && l.bedrooms > criteria.maxBedrooms) return false
      if (criteria.location) {
        const needle = criteria.location.toLowerCase()
        if (!l.location.toLowerCase().includes(needle)) return false
      }
      return true
    })
    .slice()
    .sort((a, b) => a.price - b.price)

  return maxResults > 0 ? matched.slice(0, maxResults) : matched
}

/** Picks a small set of listings by id for a side-by-side comparison. */
export function compareListings(catalog: Listing[], ids: string[]): Listing[] {
  const wanted = new Set(ids)
  return catalog.filter((l) => wanted.has(l.id)).slice(0, 4)
}

export interface LeadScore {
  score: number
  label: 'priority' | 'warm' | 'nurture' | 'unqualified'
  reasons: string[]
}

/**
 * A transparent, rule-based lead score (0-100). It exists so a broker can
 * explain why a buyer got a gold "priority" tag without asking a model.
 */
export function scoreLead(profile: LeadProfile, catalog?: Listing[]): LeadScore {
  let score = 0
  const reasons: string[] = []

  if (profile.intent === 'sale') {
    score += 20
    reasons.push('selling intent')
  } else {
    score += 10
    reasons.push('looking for inventory (rent)')
  }

  if (profile.budgetMax != null) {
    score += profile.budgetMax >= 5_000_000 ? 30 : profile.budgetMax >= 1_500_000 ? 20 : 10
    reasons.push(`budget up to AED ${formatAed(profile.budgetMax).full}`)
  } else if (profile.budgetMin != null) {
    score += 10
    reasons.push('budget floor only')
  }

  if (profile.timelineMonths != null && profile.timelineMonths <= 3) {
    score += 25
    reasons.push(`moving within ${profile.timelineMonths} month(s)`)
  } else if (profile.timelineMonths != null) {
    score += 10
    reasons.push(`timeline ${profile.timelineMonths} months`)
  }

  if (profile.readyForVisit) {
    score += 15
    reasons.push('ready to visit')
  }

  if (catalog && catalog.length > 0) {
    const matches = searchListings(catalog, {
      dealType: profile.intent,
      maxPrice: profile.budgetMax,
      minBedrooms: profile.preferredBedrooms,
      propertyType: profile.propertyType,
    })
    if (matches.length > 0) {
      score += 10
      reasons.push(`${matches.length} matching listing(s) available`)
    }
  }

  const final = Math.min(100, score)
  const label: LeadScore['label'] = final >= 70 ? 'priority' : final >= 45 ? 'warm' : final >= 20 ? 'nurture' : 'unqualified'
  return { score: final, label, reasons }
}
