import { useState } from 'react'
import { getActiveExchangeRate, setActiveExchangeRate } from '../app/compositionRoot'

export function useActiveExchangeRate() {
  const [rate, setRate] = useState(getActiveExchangeRate)

  const updateRate = (value) => {
    const savedRate = setActiveExchangeRate(value)
    setRate(savedRate)
    return savedRate
  }

  return [rate, updateRate]
}
