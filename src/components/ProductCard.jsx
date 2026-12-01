import { formatCurrency } from '../utils/format'
import { clasificarStock } from '../domain/inventory/stockPolicy'
import './ProductCard.css'

function formatStockQty(stock, um) {
  if (stock == null) return null
  if (um === 'unidad') return String(Math.round(stock))
  return Number(stock).toFixed(1)
}

function unitLabel(um) {
  return um === 'unidad' ? 'und' : (um || '')
}

const STOCK_LABEL = {
  ok:          (qty, um) => `DISP. ${qty} ${um}`,
  pedir:       (qty, um) => `ADVERTENCIA · DISP ${qty} ${um}`,
  reponer:     (qty, um) => `REPONER · DISP ${qty} ${um}`,
  agotado:     () => 'AGOTADO',
  sin_definir: () => 'SIN DEFINIR',
}

function ProductCard({ product, cartItem, tasa, onSelect }) {
  const cartQty = cartItem ? cartItem.qty : 0
  const badgeText = cartQty > 0 ? formatStockQty(cartQty, product.um) ?? '' : ''
  const status = clasificarStock(product)
  const stockQty = formatStockQty(product.stock, product.um)
  const statusText = stockQty != null
    ? STOCK_LABEL[status](stockQty, unitLabel(product.um))
    : STOCK_LABEL[status]()

  return (
    <button className="product-card" onClick={onSelect}>
      <div className={`product-badge ${cartQty > 0 ? '' : 'hidden'}`}>{badgeText}</div>
      <div className="product-img">{product.icon}</div>
      <div className="product-name">{product.name}</div>
      <div className="product-price-usd">${formatCurrency(product.price)}</div>
      <div className="product-price-bs">Bs: {formatCurrency(product.price * tasa)}</div>
      <div className={`product-card-status product-card-status--${status}`}>
        {statusText}
      </div>
    </button>
  )
}

export default ProductCard
