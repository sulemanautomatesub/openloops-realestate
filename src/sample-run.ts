import { createRealEstateConciergeAgent } from './agent'
import { extractLeadProfileSkill } from './skills'
import type { Listing } from './listings'

const CATALOG: Listing[] = [
  { id: 'DM-101', dealType: 'sale', propertyType: 'apartment', price: 1_850_000, bedrooms: 2, bathrooms: 3, areaSqft: 1_340, location: 'Dubai Marina' },
  { id: 'DM-102', dealType: 'rent', propertyType: 'apartment', price: 155_000, bedrooms: 2, bathrooms: 2, areaSqft: 1_180, location: 'Dubai Marina' },
  { id: 'PG-201', dealType: 'sale', propertyType: 'villa', price: 6_200_000, bedrooms: 4, bathrooms: 5, areaSqft: 4_900, location: 'Palm Jumeirah' },
  { id: 'BL-301', dealType: 'sale', propertyType: 'apartment', price: 920_000, bedrooms: 1, bathrooms: 1, areaSqft: 720, location: 'Business Bay' },
  { id: 'AL-402', dealType: 'rent', propertyType: 'apartment', price: 98_000, bedrooms: 1, bathrooms: 1, areaSqft: 640, location: 'Al Barsha' },
]

const agent = createRealEstateConciergeAgent({ catalog: CATALOG })

console.log('Agent tools:', agent.tools.map((tool) => tool.name).join(', '))
console.log('Skill ready:', extractLeadProfileSkill.name)
console.log('')

// The factory is just a chassis: real runs need MongoDB + a model, exactly
// like openloops itself. Pure logic lives in the tools, which run without either.
const searchTool = agent.tools.find((tool) => tool.name === 'search_listings')!
const tests = [
  searchTool.validate({ deal_type: 'sale', max_price: 2_500_000 }),
  searchTool.validate({ deal_type: 'sale', bogus: true } as never),
]
console.log('Schema validation is a rule, not a promise:', tests)
