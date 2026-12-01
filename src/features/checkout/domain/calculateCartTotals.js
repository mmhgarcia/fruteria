/**
 * @param {Array<{ totalUSD?: number }>} items
 * @param {number} tasa
 */
export function calculateCartTotals(items, tasa) {
  const list = Array.isArray(items) ? items : []
  const totalUSD = list.reduce((sum, item) => sum + (Number(item.totalUSD) || 0), 0)
  const totalBS = totalUSD * (Number(tasa) || 0)
  return { totalUSD, totalBS, count: list.length }
}
