function amount(value) {
  return value || 0
}

function aggregateProducts(sales) {
  const products = new Map()

  for (const sale of sales || []) {
    const tasa = amount(sale.tasa)
    for (const item of sale.items || []) {
      const key = item.id ?? item.name
      const previous = products.get(key) || {
        id: item.id,
        nombre: item.name,
        name: item.name,
        icon: item.icon || '📦',
        um: item.um || 'unidad',
        cant: 0,
        qty: 0,
        totalUSD: 0,
        totalBS: 0,
        operaciones: 0,
      }
      const qty = amount(item.qty)
      const totalUSD = amount(item.totalUSD)
      previous.cant += qty
      previous.qty += qty
      previous.totalUSD += totalUSD
      previous.totalBS += totalUSD * tasa
      previous.operaciones += 1
      products.set(key, previous)
    }
  }

  return Array.from(products.values())
}

export function calculateSalesSummary(sales) {
  let totalUSD = 0
  let totalBS = 0
  let divisaUSD = 0
  let efectivoBS = 0
  let pagomovilBS = 0
  let puntoBS = 0

  for (const sale of sales || []) {
    totalUSD += amount(sale.totalUSD)
    totalBS += amount(sale.totalBS)
    divisaUSD += amount(sale.divisaUSD)
    efectivoBS += amount(sale.efectivoBS)
    pagomovilBS += amount(sale.pagomovilMonto)
    puntoBS += amount(sale.puntoMonto)
  }

  const totalVentas = (sales || []).length
  const metodos = [
    { metodo: 'Efectivo $', usd: divisaUSD, bs: 0 },
    { metodo: 'Efectivo Bs', usd: 0, bs: efectivoBS },
    { metodo: 'Pago Móvil', usd: 0, bs: pagomovilBS },
    { metodo: 'Punto', usd: 0, bs: puntoBS },
  ].filter((method) => method.usd > 0 || method.bs > 0)

  const productos = aggregateProducts(sales)
    .sort((a, b) => b.totalUSD - a.totalUSD)
    .map(({ id, nombre, icon, um, cant, totalUSD: productUSD, totalBS: productBS }) => ({
      id,
      nombre,
      icon,
      um,
      cant,
      totalUSD: productUSD,
      totalBS: productBS,
    }))

  return {
    totalVentas,
    totalUSD,
    totalBS,
    ticketPromedio: totalVentas > 0 ? totalUSD / totalVentas : 0,
    metodos,
    productos,
  }
}

export function calculateBestSellingProducts(sales) {
  const ranking = aggregateProducts(sales)
    .sort((a, b) => b.cant - a.cant || b.totalUSD - a.totalUSD)
    .map(({ nombre, ...product }) => ({ ...product, nombre }))

  return {
    ranking,
    totalProductos: ranking.length,
    totalUnidades: ranking.reduce((sum, product) => sum + product.cant, 0),
    totalIngresos: ranking.reduce((sum, product) => sum + product.totalUSD, 0),
    top1: ranking[0],
  }
}

export function calculateDailyTickets(sales) {
  const sortedSales = [...(sales || [])]
    .sort((a, b) => new Date(a.date) - new Date(b.date))

  return {
    sales: sortedSales,
    totalUSD: sortedSales.reduce((sum, sale) => sum + amount(sale.totalUSD), 0),
    totalBS: sortedSales.reduce((sum, sale) => sum + amount(sale.totalBS), 0),
  }
}

export function calculateTopProductsByRevenue(sales, limit = 5) {
  return aggregateProducts(sales)
    .sort((a, b) => b.totalUSD - a.totalUSD)
    .slice(0, limit)
    .map(({ id, name, icon, um, totalUSD, qty }) => ({ id, name, icon, um, totalUSD, qty }))
}

export function calculateDashboardSales(sales) {
  let ventasUSD = 0
  let ventasBS = 0
  for (const sale of sales || []) {
    ventasUSD += amount(sale.totalUSD)
    ventasBS += amount(sale.totalBS)
  }
  const tickets = (sales || []).length

  return {
    kpis: {
      ventasUSD,
      ventasBS,
      tickets,
      ticketPromedio: tickets > 0 ? ventasUSD / tickets : 0,
    },
    top: calculateTopProductsByRevenue(sales),
  }
}
