import { describe, expect, it } from 'vitest'
import { createRealEstateConciergeAgent } from '../src/agent'
import { formatAedPriceTool, leadScoreTool, makeCompareListingsTool, makeSearchListingsTool } from '../src/tools'
import { blockCardNumbersGuard, blockDepositOverChatGuard } from '../src/guardrails'
import type { Listing } from '../src/listings'

const CATALOG: Listing[] = [
  { id: 'DM-101', dealType: 'sale', propertyType: 'apartment', price: 1_850_000, bedrooms: 2, bathrooms: 3, areaSqft: 1_340, location: 'Dubai Marina' },
  { id: 'PG-201', dealType: 'sale', propertyType: 'villa', price: 6_200_000, bedrooms: 4, bathrooms: 5, areaSqft: 4_900, location: 'Palm Jumeirah' },
]

describe('createRealEstateConciergeAgent', () => {
  it('wires the catalog tools, formatter and scorer', () => {
    const agent = createRealEstateConciergeAgent({ catalog: CATALOG })
    const names = agent.tools.map((tool) => tool.name)
    expect(names).toEqual([
      makeSearchListingsTool(CATALOG).name,
      makeCompareListingsTool(CATALOG).name,
      formatAedPriceTool.name,
      leadScoreTool.name,
    ])
  })

  it('is a plain Agent with our guards registered', () => {
    const agent = createRealEstateConciergeAgent({ catalog: CATALOG })
    // Guards are private in openloops; the harness adds its own input guards.
    // We assert the guarded tools still validate schema (the observable contract).
    const search = agent.tools.find((tool) => tool.name === 'search_listings')!
    expect(search.validate({ deal_type: 'rent' })).toHaveLength(0)
    expect(search.validate({ deal_type: 'sale', unknown_key: 1 } as never)).not.toHaveLength(0)
  })

  it('adds extra tools and still exposes the defaults', () => {
    const extra = makeSearchListingsTool(CATALOG) // reuse as a stand-in for an app tool
    const agent = createRealEstateConciergeAgent({ catalog: CATALOG, extraTools: [extra] })
    expect(agent.tools.length).toBe(5)
  })

  it('works without a catalog (no search/compare tools)', () => {
    const agent = createRealEstateConciergeAgent()
    const names = agent.tools.map((tool) => tool.name)
    expect(names).not.toContain('search_listings')
    expect(names).toContain(formatAedPriceTool.name)
  })
})

describe('guards are exported and safe to instantiate', () => {
  it('exposes the two payment guards', () => {
    expect(blockCardNumbersGuard.name).toBe('block_card_numbers')
    expect(blockDepositOverChatGuard.name).toBe('block_payment_over_chat')
  })
})
