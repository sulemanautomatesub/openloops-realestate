import { BaseParams, Tool } from 'openloops/tools'
import { PROPERTY_TYPES, compareListings, formatAed, scoreLead, searchListings, type DealType, type LeadProfile, type LeadScore, type Listing, type PropertyType, type SearchCriteria } from './listings'

export { PROPERTY_TYPES, compareListings, formatAed, scoreLead, searchListings }
export type { DealType, LeadProfile, LeadScore, Listing, PropertyType, SearchCriteria }

export const LISTING_DIGEST_FIELDS = ['id', 'dealType', 'propertyType', 'price', 'bedrooms', 'bathrooms', 'areaSqft', 'location'] as const

/** Keeps listings small in the prompt: everything the model needs to answer, nothing more. */
function digestListing(listing: Listing): Pick<Listing, (typeof LISTING_DIGEST_FIELDS)[number]> {
  const digest: Record<string, unknown> = {}
  for (const field of LISTING_DIGEST_FIELDS) digest[field] = listing[field]
  return digest as Pick<Listing, (typeof LISTING_DIGEST_FIELDS)[number]>
}

/**
 * Returns a human price for a reply: "AED 6,500,000" and "AED 6.5M".
 * Global tool — no catalog required, no network.
 */
export const formatAedPriceTool = new Tool({
  name: 'format_aed_price',
  description: 'Format an AED amount as a reply-ready price string.',
  destructive: false,
  parameters: {
    type: 'object',
    properties: {
      amount: { type: 'number', description: 'Price in AED (whole amount)' },
    },
    required: ['amount'],
    additionalProperties: false,
  },
  handler: async (params: BaseParams & { amount: number }) => {
    const { full, short } = formatAed(params.amount)
    return { data: { full, short } }
  },
})

export interface SearchListingsParams {
  deal_type?: DealType
  property_type?: PropertyType
  max_price?: number
  min_bedrooms?: number
  location?: string
  max_results?: number
}

/**
 * Searches a brokerage's catalog against the user's criteria, cheapest first.
 * The catalog is closed over at build time, so the same agent instance can be
 * cheap to rebuild and the tool stays a pure function in tests.
 */
export function makeSearchListingsTool(catalog: Listing[]): Tool {
  return new Tool({
    name: 'search_listings',
    description: 'Search the brokerage catalog and return matching properties, cheapest first. Prices are AED; rent listings are AED per year.',
    destructive: false,
    parameters: {
      type: 'object',
      properties: {
        deal_type: { type: 'string', enum: ['sale', 'rent'], description: 'Buy (sale) or rent' },
        property_type: { type: 'string', enum: PROPERTY_TYPES, description: 'Type of property' },
        max_price: { type: 'number', description: 'Upper budget in AED' },
        min_bedrooms: { type: 'number', description: 'Minimum bedrooms' },
        location: { type: 'string', description: 'Area or community, e.g. Dubai Marina' },
        max_results: { type: 'number', description: 'Maximum results to return (default 10)' },
      },
      required: [],
      additionalProperties: false,
    },
    handler: async (params: BaseParams & SearchListingsParams) => {
      const criteria: SearchCriteria = {
        dealType: params.deal_type,
        propertyType: params.property_type,
        maxPrice: params.max_price,
        minBedrooms: params.min_bedrooms,
        location: params.location,
        maxResults: params.max_results,
      }
      const found = searchListings(catalog, criteria)
      return { data: { count: found.length, listings: found.map(digestListing) } }
    },
  })
}

/**
 * Returns a side-by-side digest of up to four listings by id, for comparisons.
 */
export function makeCompareListingsTool(catalog: Listing[]): Tool {
  return new Tool({
    name: 'compare_listings',
    description: 'Return up to four listings by id so the user can compare them side by side.',
    destructive: false,
    parameters: {
      type: 'object',
      properties: {
        ids: { type: 'array', items: { type: 'string' }, description: 'Listing ids to compare' },
      },
      required: ['ids'],
      additionalProperties: false,
    },
    handler: async (params: BaseParams & { ids: string[] }) => {
      const found = compareListings(catalog, Array.isArray(params.ids) ? params.ids : [])
      return { data: { count: found.length, listings: found.map(digestListing) } }
    },
  })
}

export interface LeadScoreParams {
  intent: DealType
  budget_max?: number
  budget_min?: number
  timeline_months?: number
  ready_for_visit?: boolean
  property_type?: PropertyType
  preferred_bedrooms?: number
}

/**
 * Scores a qualified lead profile on transparent rules (0-100) and explains it.
 * Global tool — no model involved, so the score is deterministic and auditable.
 */
export const leadScoreTool = new Tool({
  name: 'score_lead',
  description: 'Score a qualified lead profile from 0 to 100 with the reasons behind the score.',
  destructive: false,
  parameters: {
    type: 'object',
    properties: {
      intent: { type: 'string', enum: ['sale', 'rent'], description: 'Is the user buying (sale) or renting?' },
      budget_max: { type: 'number', description: 'Their upper budget in AED' },
      budget_min: { type: 'number', description: 'Their lower budget in AED' },
      timeline_months: { type: 'number', description: 'When they plan to move, in months' },
      ready_for_visit: { type: 'boolean', description: 'Are they ready to visit a property?' },
      property_type: { type: 'string', enum: PROPERTY_TYPES, description: 'Preferred property type' },
      preferred_bedrooms: { type: 'number', description: 'Preferred bedrooms' },
    },
    required: ['intent'],
    additionalProperties: false,
  },
  handler: async (params: BaseParams & LeadScoreParams) => {
    const result: LeadScore = scoreLead({
      intent: params.intent,
      budgetMax: params.budget_max,
      budgetMin: params.budget_min,
      timelineMonths: params.timeline_months,
      readyForVisit: params.ready_for_visit,
      propertyType: params.property_type,
      preferredBedrooms: params.preferred_bedrooms,
    })
    return { data: { score: result.score, label: result.label, reasons: result.reasons } }
  },
})
