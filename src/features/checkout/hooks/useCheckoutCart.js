import { useMemo } from 'react'
import { useLocalStorage } from '../../../hooks/useLocalStorage'
import { calculateCartTotals } from '../domain/calculateCartTotals'

export function useCheckoutCart(tasa) {
  const [cart, setCart] = useLocalStorage('fruteria-cart', [])
  const totals = useMemo(() => calculateCartTotals(cart, tasa), [cart, tasa])

  const addToCart = (product, qty) => {
    setCart((previous) => {
      const existing = previous.find((item) => item.id === product.id)
      if (existing) {
        const newQty = existing.qty + qty
        return previous.map((item) =>
          item.id === product.id
            ? {
                ...item,
                qty: newQty,
                totalUSD: newQty * item.price,
                stock: product.stock ?? item.stock ?? null,
                stockMin: product.stockMin ?? item.stockMin ?? null,
              }
            : item
        )
      }

      return [
        ...previous,
        {
          id: product.id,
          name: product.name,
          icon: product.icon,
          um: product.um,
          price: product.price,
          ramo: product.ramo || '',
          qty,
          totalUSD: qty * product.price,
          stock: product.stock ?? null,
          stockMin: product.stockMin ?? null,
        },
      ]
    })
  }

  const removeItem = (index) => {
    setCart((previous) => previous.filter((_, itemIndex) => itemIndex !== index))
  }

  const editCartItem = (index, newQty) => {
    setCart((previous) =>
      previous.map((item, itemIndex) =>
        itemIndex === index
          ? { ...item, qty: newQty, totalUSD: newQty * item.price }
          : item
      )
    )
  }

  return { cart, setCart, totals, addToCart, removeItem, editCartItem }
}
