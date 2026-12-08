import { describe, expect, it } from 'vitest'
import type { InputGuardContext } from 'openloops/guardrails'
import { blockCardNumbersGuard, blockDepositOverChatGuard } from '../src/guardrails'

function context(message: string): InputGuardContext {
  return {
    message,
    chat: { _id: 'chat-1' } as never,
    actor: { userId: 'test-user' } as never,
    skillParams: {} as never,
    logger: { info: () => undefined, warn: () => undefined, error: () => undefined } as never,
  }
}

describe('blockCardNumbersGuard', () => {
  const cases = [
    'here is my card 4111111111111111 to pay the booking',
    'mastercard: 5555555555554444',
    'amex 378282246310005',
  ]
  it.each(cases)('blocks a card number: %s', async (message) => {
    const result = await blockCardNumbersGuard.run(context(message))
    expect(result.passed).toBe(false)
  })

  it('lets an ordinary listing ask through', async () => {
    const result = await blockCardNumbersGuard.run(context('Do you have a 2 bedroom near Dubai Marina for sale?'))
    expect(result.passed).toBe(true)
  })
})

describe('blockDepositOverChatGuard', () => {
  it('blocks a request to pay a deposit in chat', async () => {
    const result = await blockDepositOverChatGuard.run(context('Can I pay the deposit with my card now?'))
    expect(result.passed).toBe(false)
  })

  it('blocks a request that mixes transfer + fee wording', async () => {
    const result = await blockDepositOverChatGuard.run(context('I want to transfer the booking fee to you directly'))
    expect(result.passed).toBe(false)
  })

  it('does not block a normal question that mentions a fee once', async () => {
    const result = await blockDepositOverChatGuard.run(context('What is the deposit for this villa?'))
    expect(result.passed).toBe(true)
  })
})

describe('guard metadata', () => {
  it('derives a stable ref and carries a user-facing reply', () => {
    expect(blockCardNumbersGuard.ref).toMatch(/^[A-Za-z0-9+/=]{32}$/)
    expect(blockCardNumbersGuard.type).toBe('input')
    expect(blockDepositOverChatGuard.reply.length).toBeGreaterThan(10)
  })
})
