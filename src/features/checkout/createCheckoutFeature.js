import { createConfirmSale } from './application/use-cases/confirmSale'

export function createCheckoutFeature({ salesRepository }) {
  return Object.freeze({
    confirmSale: createConfirmSale({ salesRepository }),
  })
}
