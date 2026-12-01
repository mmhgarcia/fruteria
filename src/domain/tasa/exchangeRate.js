export function normalizeExchangeRate(input) {
  const tasa = Number(input?.tasa)
  if (!Number.isFinite(tasa) || tasa <= 0) {
    throw new Error('La tasa debe ser un número mayor que cero')
  }

  const fecha_tasa = String(input?.fecha_tasa || '')
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha_tasa)) {
    throw new Error('La fecha de la tasa debe ser válida')
  }
  const parsedDate = new Date(`${fecha_tasa}T00:00:00.000Z`)
  if (!Number.isFinite(parsedDate.getTime()) || parsedDate.toISOString().slice(0, 10) !== fecha_tasa) {
    throw new Error('La fecha de la tasa debe ser válida')
  }

  return { fecha_tasa, tasa }
}

export function normalizeActiveExchangeRate(value) {
  const tasa = Number(value)
  if (!Number.isFinite(tasa) || tasa <= 0) {
    throw new Error('La tasa activa debe ser un número mayor que cero')
  }
  return tasa
}
