import { Agent, type AgentLoop } from 'openloops/core'
import { AgiLoop } from 'openloops/loops'
import { formatAedPriceTool, leadScoreTool, makeCompareListingsTool, makeSearchListingsTool } from './tools'
import { blockCardNumbersGuard, blockDepositOverChatGuard } from './guardrails'
import type { Listing } from './listings'

export { Agent, AgiLoop }
export type { AgentLoop } from 'openloops/core'
export type { Listing } from './listings'

export interface RealEstateAgentOptions {
  /** The brokerage's catalog the model can search, filter and compare. */
  catalog?: Listing[]
  /** Any `AgentLoop`; defaults to the built-in `AgiLoop`. */
  loop?: AgentLoop
  /** Extra tools appended after the concierge defaults. */
  extraTools?: import('openloops/tools').Tool[]
  /** Extra guards appended after the payment guards. */
  extraGuards?: import('openloops/guardrails').Guard[]
}

/**
 * Builds a ready-to-run `openloops` `Agent` wired for a brokerage concierge:
 * price formatting, catalog search/compare, transparent lead scoring, and
 * guards that keep card numbers and in-chat payments out of the conversation.
 */
export function createRealEstateConciergeAgent(options: RealEstateAgentOptions = {}): Agent {
  const loop = options.loop ?? new AgiLoop()
  const agent = new Agent({ loop })

  if (options.catalog && options.catalog.length > 0) {
    agent.addTool(makeSearchListingsTool(options.catalog))
    agent.addTool(makeCompareListingsTool(options.catalog))
  }
  agent.addTool(formatAedPriceTool)
  agent.addTool(leadScoreTool)

  agent.addGuard(blockCardNumbersGuard)
  agent.addGuard(blockDepositOverChatGuard)

  for (const tool of options.extraTools ?? []) agent.addTool(tool)
  for (const guard of options.extraGuards ?? []) agent.addGuard(guard)

  return agent
}
