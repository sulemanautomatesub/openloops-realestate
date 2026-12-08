/**
 * @sulemanautomates/openloops-realestate
 * A small lead-qualification concierge built on the openloops agent harness.
 */
export { PROPERTY_TYPES, compareListings, formatAed, scoreLead, searchListings } from './listings'
export type { DealType, LeadProfile, LeadScore, Listing, PropertyType, SearchCriteria } from './listings'
export {
  LISTING_DIGEST_FIELDS,
  formatAedPriceTool,
  leadScoreTool,
  makeCompareListingsTool,
  makeSearchListingsTool,
} from './tools'
export type { LeadScoreParams, SearchListingsParams } from './tools'
export { blockCardNumbersGuard, blockDepositOverChatGuard } from './guardrails'
export { extractLeadProfileSkill } from './skills'
export { createRealEstateConciergeAgent, AgiLoop, Agent } from './agent'
export type { RealEstateAgentOptions } from './agent'
export type { AgentLoop } from 'openloops/core'
