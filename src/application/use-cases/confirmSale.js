import { createSaleSnapshot } from '../../domain/sales/createSaleSnapshot'

/**
 * @param {{ salesRepository: import('../ports/salesRepository').SalesRepository }} dependencies
 */
export function createConfirmSale({ salesRepository }) {
  return async function confirmSale({ cart, tasa, paymentData }) {
    const { sale, stockItems } = createSaleSnapshot({ cart, tasa, paymentData })
    const result = await salesRepository.confirmSale({ sale, items: stockItems })

    return {
      sale: { ...sale, id: result.saleId },
      saleId: result.saleId,
      faltantes: result.faltantes,
      alertas: result.alertas,
    }
  }
}
