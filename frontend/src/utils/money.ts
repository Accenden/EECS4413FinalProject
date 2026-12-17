export const ESTIMATED_TAX_RATE = 0.13
const cad = new Intl.NumberFormat('en-CA', {
  style: 'currency',
  currency: 'CAD',
})
export const money = (cents: number) => cad.format(cents / 100)
export const toCents = (amount: number) => Math.round(amount * 100)
export const estimatedTax = (subtotalCents: number) =>
  Math.round(subtotalCents * ESTIMATED_TAX_RATE)
