import { describe, expect, it } from 'vitest'
import type { BaseParams } from 'openloops/tools'
import {
  formatAedPriceTool,
  leadScoreTool,
  makeCompareListingsTool,
  makeSearchListingsTool,
} from '../src/tools'
import type { Listing } from '../src/listings'

const BASE: BaseParams = {
  actor: { userId: 'test-user' },
  sessionId: 'session-1',
  answerId: 'answer-1',
} as unknown as BaseParams

const CATALOG: Listing[] = [
  { id: 'DM-101', dealType: 'sale', propertyType: 'apartment', price: 1_850_000, bedrooms: 2, bathrooms: 3, areaSqft: 1_340, location: 'Dubai Marina' },
  { id: 'DM-102', dealType: 'rent', propertyType: 'apartment', price: 155_000, bedrooms: 2, bathrooms: 2, areaSqft: 1_180, location: 'Dubai Marina' },
  { id: 'PG-201', dealType: 'sale', propertyType: 'villa', price: 6_200_000, bedrooms: 4, bathrooms: 5, areaSqft: 4_900, location: 'Palm Jumeirah' },
]

describe('formatAedPriceTool', () => {
  it('validates its schema — a missing amount is rejected', () => {
    expect(formatAedPriceTool.validate({})).toContain('Missing required argument "amount"')
    expect(formatAedPriceTool.validate({ amount: 1500 })).toHaveLength(0)
  })

  it('returns a full and short price', async () => {
    const result = await formatAedPriceTool.run({ ...BASE, amount: 1_850_000 })
    expect(result.data).toEqual({ full: 'AED 1,850,000', short: 'AED 1.85M' })
  })
})

describe('makeSearchListingsTool', () => {
  const tool = makeSearchListingsTool(CATALOG)

  it('rejects unknown arguments because the schema is closed', () => {
    expect(tool.validate({ deal_type: 'sale', max_price: 2_000_000 })).toHaveLength(0)
    expect(tool.validate({ deal_type: 'sale', bogus: true })).toContain('Unknown argument "bogus"')
  })

  it('runs the search and returns digests without extra fields', async () => {
    const result = await tool.run({ ...BASE, deal_type: 'sale', max_price: 2_000_000 })
    expect(result.data.count).toBe(1)
    expect(result.data.listings[0]).toEqual({
      id: 'DM-101', dealType: 'sale', propertyType: 'apartment', price: 1_850_000,
      bedrooms: 2, bathrooms: 3, areaSqft: 1_340, location: 'Dubai Marina',
    })
  })
})

describe('makeCompareListingsTool', () => {
  const tool = makeCompareListingsTool(CATALOG)

  it('requires ids', () => {
    expect(tool.validate({})).toContain('Missing required argument "ids"')
  })

  it('returns the requested listings', async () => {
    const result = await tool.run({ ...BASE, ids: ['PG-201', 'DM-102'] })
    expect(result.data.count).toBe(2)
  })
})

describe('leadScoreTool', () => {
  it('requires an intent', () => {
    expect(leadScoreTool.validate({})).toContain('Missing required argument "intent"')
  })

  it('scores a strong buyer and explains it', async () => {
    const result = await leadScoreTool.run({ ...BASE, intent: 'sale', budget_max: 6_000_000, timeline_months: 1, ready_for_visit: true })
    expect(result.data.score).toBeGreaterThanOrEqual(70)
    expect(result.data.label).toBe('priority')
    expect(result.data.reasons.length).toBeGreaterThan(0)
  })

  it('rejects a bad enum value at validation time', () => {
    expect(leadScoreTool.validate({ intent: 'lease' })).toContain('Argument "intent" must be one of: sale, rent')
  })
})
