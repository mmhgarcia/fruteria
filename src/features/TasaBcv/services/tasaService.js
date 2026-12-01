import {
  addExchangeRate,
  deleteExchangeRate,
  getExchangeRates,
  getLatestExchangeRate,
  updateExchangeRate,
} from '../../../app/compositionRoot'

export const getTasas = getExchangeRates
export const addTasa = addExchangeRate
export const updateTasa = updateExchangeRate
export const deleteTasa = deleteExchangeRate
export const getUltimaTasa = getLatestExchangeRate
