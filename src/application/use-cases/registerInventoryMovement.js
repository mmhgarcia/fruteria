import { MOVEMENT_TYPES } from '../../domain/inventory/stockPolicy'
import { calcularCostoUnitario } from '../../domain/inventory/inventoryMovement'

/**
 * @param {{
 *   inventoryRepository: import('../ports/inventoryRepository').InventoryRepository,
 *   settingsRepository: import('../ports/inventorySettingsRepository').InventorySettingsRepository
 * }} dependencies
 */
export function createRegisterInventoryMovement({ inventoryRepository, settingsRepository }) {
  return async function registerInventoryMovement({
    productId,
    tipo,
    cantidad,
    motivo = '',
    costoTotal = null,
    ref = null,
  }) {
    if (!productId) throw new Error('registrarMovimiento: productId requerido')
    cantidad = Number(cantidad)
    if (!Number.isFinite(cantidad) || cantidad === 0) {
      throw new Error('registrarMovimiento: cantidad inválida')
    }
    if (tipo !== MOVEMENT_TYPES.AJUSTE && cantidad < 0) {
      throw new Error('registrarMovimiento: cantidad debe ser > 0')
    }
    if (!Object.values(MOVEMENT_TYPES).includes(tipo)) {
      throw new Error(`registrarMovimiento: tipo inválido "${tipo}"`)
    }

    const hasPurchaseCost = costoTotal !== null && costoTotal !== undefined
    const normalizedPurchaseCost = hasPurchaseCost ? Number(costoTotal) : null
    if (tipo === MOVEMENT_TYPES.ENTRADA && hasPurchaseCost &&
      (!Number.isFinite(normalizedPurchaseCost) || normalizedPurchaseCost < 0)) {
      throw new Error('registrarMovimiento: costo total de compra inválido')
    }

    const costoUnitario = tipo === MOVEMENT_TYPES.ENTRADA && hasPurchaseCost
      ? calcularCostoUnitario(normalizedPurchaseCost, cantidad)
      : null
    const valuationMethod = costoUnitario !== null
      ? await settingsRepository.getValuationMethod()
      : null

    return inventoryRepository.registerMovement({
      productId,
      tipo,
      cantidad,
      motivo,
      costoUnitario,
      ref,
      valuationMethod,
    })
  }
}
