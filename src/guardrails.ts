import { Guard, type InputGuardContext } from 'openloops/guardrails'

const CARD_LUHS = /\b(?:4\d{12}(?:\d{3})?|5[1-5]\d{14}|3[47]\d{13}|6(?:011|5\d{2})\d{12})\b/
const CVV = /\b\d{3,4}\b/

/**
 * Blocks user messages that carry a full card number (Visa, Mastercard, Amex,
 * Discover) or a bare CVV. Real-estate chats should never ask a bot to store
 * payment details; agents have no right to see a card in a listing chat.
 */
export const blockCardNumbersGuard = new Guard({
  name: 'block_card_numbers',
  type: 'input',
  reply: [
    'I cannot collect or store card numbers in this chat.',
    'For any booking or deposit, complete the payment on our verified payment page — never paste card details into a chat.',
  ].join(' '),
  handler: ({ message }: InputGuardContext) => {
    if (CARD_LUHS.test(message) || CVV.test(message)) {
      return { passed: false, reason: 'Found a card number or CVV in the message' }
    }
    return { passed: true }
  },
})

const DEPOSIT_ASK_PATTERNS = [
  /\b(deposit|booking fee|holding fee|reservation fee)\b/i,
  /\b(pay|paying|transfer|send)\b/i,
  /\b(card (number|details)|cardholder|billing details|iban)\b/i,
]

/**
 * Blocks a buyer asking the bot to take a payment (deposit, booking fee) inside
 * the chat. The request itself is redirected, not the user blocked for life.
 */
export const blockDepositOverChatGuard = new Guard({
  name: 'block_payment_over_chat',
  type: 'input',
  reply: [
    'I can help you reserve or visit a property, but I cannot take payments in this chat.',
    'Ask the agent for the verified payment link and complete the payment there.',
  ].join(' '),
  handler: ({ message }: InputGuardContext) => {
    const matched = DEPOSIT_ASK_PATTERNS.filter((pattern) => pattern.test(message)).length
    if (matched >= 2) {
      return { passed: false, reason: 'Message mixes payment terms: taking a payment in chat is not allowed' }
    }
    return { passed: true }
  },
})
