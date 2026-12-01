import {
  normalizeActiveExchangeRate,
  normalizeExchangeRate,
} from '../../domain/tasa/exchangeRate'

export function createGetExchangeRates({ exchangeRateRepository }) {
  return function getExchangeRates() {
    return exchangeRateRepository.getAll()
  }
}

export function createAddExchangeRate({ exchangeRateRepository }) {
  return function addExchangeRate(input) {
    return exchangeRateRepository.add(normalizeExchangeRate(input))
  }
}

export function createUpdateExchangeRate({ exchangeRateRepository }) {
  return function updateExchangeRate(id, input) {
    if (!Number.isInteger(Number(id)) || Number(id) <= 0) {
      throw new Error('Identificador de tasa inválido')
    }
    return exchangeRateRepository.update(Number(id), normalizeExchangeRate(input))
  }
}

export function createDeleteExchangeRate({ exchangeRateRepository }) {
  return function deleteExchangeRate(id) {
    if (!Number.isInteger(Number(id)) || Number(id) <= 0) {
      throw new Error('Identificador de tasa inválido')
    }
    return exchangeRateRepository.delete(Number(id))
  }
}

export function createGetLatestExchangeRate({ exchangeRateRepository }) {
  return async function getLatestExchangeRate() {
    const rates = await exchangeRateRepository.getAll()
    return rates.length > 0 ? rates[0].tasa : null
  }
}

export function createGetActiveExchangeRate({ activeExchangeRateRepository }) {
  return function getActiveExchangeRate() {
    return activeExchangeRateRepository.get()
  }
}

export function createSetActiveExchangeRate({ activeExchangeRateRepository }) {
  return function setActiveExchangeRate(value) {
    return activeExchangeRateRepository.set(normalizeActiveExchangeRate(value))
  }
}
