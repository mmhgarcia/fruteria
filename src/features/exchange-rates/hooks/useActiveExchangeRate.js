import { useState } from 'react'

export function useActiveExchangeRate({ getActiveExchangeRate, setActiveExchangeRate }) {
  const [rate, setRate] = useState(getActiveExchangeRate)

  const updateRate = (value) => {
    const savedRate = setActiveExchangeRate(value)
    setRate(savedRate)
    return savedRate
  }

  return [rate, updateRate]
}
