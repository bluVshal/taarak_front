export function money(cents) {
  return `Rs ${(cents / 100).toLocaleString('en-GB', { minimumFractionDigits: cents % 100 ? 2 : 0, maximumFractionDigits: 2 })}`
}

export const points = (n) => n.toLocaleString('en-GB')

const timeFormat = new Intl.DateTimeFormat('en-GB', { timeZone: 'Indian/Mauritius', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
export const when = (iso) => timeFormat.format(new Date(iso))

/** "1,250.50" → 125050 cents; null when it isn't a positive amount with at most two decimals. */
export function parseRupees(text) {
  const clean = text.replace(/[,\s]/g, '')
  if (!/^\d{1,7}(\.\d{1,2})?$/.test(clean)) return null
  const cents = Math.round(Number(clean) * 100)
  return cents > 0 ? cents : null
}
