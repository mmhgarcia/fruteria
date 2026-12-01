import { createIndexedDbExchangeRateRepository } from './adapters/persistence/indexeddb/indexedDbExchangeRateRepository'
import { createLocalStorageActiveExchangeRateRepository } from './adapters/storage/localStorage/activeExchangeRateRepository'
import {
  createAddExchangeRate,
  createDeleteExchangeRate,
  createGetActiveExchangeRate,
  createGetExchangeRates,
  createGetLatestExchangeRate,
  createSetActiveExchangeRate,
  createUpdateExchangeRate,
} from './application/use-cases/manageExchangeRates'

export function createExchangeRatesFeature({
  exchangeRateRepository = createIndexedDbExchangeRateRepository(),
  activeExchangeRateRepository = createLocalStorageActiveExchangeRateRepository(),
} = {}) {
  return Object.freeze({
    getExchangeRates: createGetExchangeRates({ exchangeRateRepository }),
    addExchangeRate: createAddExchangeRate({ exchangeRateRepository }),
    updateExchangeRate: createUpdateExchangeRate({ exchangeRateRepository }),
    deleteExchangeRate: createDeleteExchangeRate({ exchangeRateRepository }),
    getLatestExchangeRate: createGetLatestExchangeRate({ exchangeRateRepository }),
    getActiveExchangeRate: createGetActiveExchangeRate({ activeExchangeRateRepository }),
    setActiveExchangeRate: createSetActiveExchangeRate({ activeExchangeRateRepository }),
  })
}
