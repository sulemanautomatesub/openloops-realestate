import { Skill } from 'openloops/skills'
import type { LeadProfile } from './listings'

export { Skill }
export type { LeadProfile } from './listings'

const OUTPUT_SCHEMA: { fields: Array<[keyof LeadProfile, string]> } = {
  fields: [
    ['intent', '"sale" (buying) or "rent" (renting)'],
    ['budgetMin', 'lower budget in AED, or omit'],
    ['budgetMax', 'upper budget in AED, or omit'],
    ['timelineMonths', 'months until the move (e.g. 2), or omit'],
    ['preferredLocations', 'array of area names, or omit'],
    ['preferredBedrooms', 'a whole number of bedrooms, or omit'],
    ['propertyType', 'apartment | villa | townhouse | penthouse | office, or omit'],
    ['readyForVisit', 'true only if the user is ready to visit, or omit'],
    ['contactPreference', '"whatsapp" | "email" | "call", or omit'],
  ],
}

/**
 * Turns a free-form opening message into a structured `LeadProfile`.
 *
 * Skills are the LLM-backed reasoning steps of a loop. This one is shared for
 * reuse: any custom loop (see `openloops/loops`) can call it with a user
 * message and get a profile JSON compatible with `score_lead`.
 */
export const extractLeadProfileSkill = new Skill<{
  profile: LeadProfile
  summary: string
}>({
  name: 'extract_lead_profile',
  version: '0.1.0',
  description: 'Extract a buyer/seller profile from an opening message.',
  thinking: 'low',
  systemInstructions: {
    task: 'You qualify a real-estate lead. Read INPUT.user_message and answer STRICT JSON.',
    output_shape: {
      profile: {
        ...Object.fromEntries(OUTPUT_SCHEMA.fields.map(([key, description]) => [key, { description }])),
      },
      summary: 'A one-sentence label an agent can paste into a CRM, e.g. "2BR in Dubai Marina, wants to buy under AED 2M."',
    },
    rules: [
      'NEVER invent budget, timeline, bedrooms or locations the user did not state.',
      'Do not answer anything except the JSON object.',
      'If nothing can be told, return {"profile": {"intent": "rent"}, "summary": "Missing details — ask budget, area and bedroom count."}',
      'Keep budget values in AED.',
    ],
  },
})
