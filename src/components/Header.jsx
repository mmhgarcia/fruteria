import { useState } from 'react'
import { CartModal } from '../features/checkout'
import { formatCurrency } from '../utils/format'
import './Header.css'

function Header({
  cartCount,
  totalUSD,
  totalBS,
  tasa,
  searchTerm,
  onSearchChange,
  onMenuToggle,
  cart,
  totals,
  onRemoveItem,
  onEditItem,
  companyName,
  alertCount,
  onAlertClick,
  stockAlerts,
  onStockBadgeClick,
}) {
  const [cartOpen, setCartOpen] = useState(false)

  return (
    <>
      <header className="header">
        <div className="header-top">
          <button
            className="menu-btn"
            onClick={onMenuToggle}
            aria-label="Abrir menú"
          >
            ☰
          </button>
          <span className="header-brand">{companyName || 'Frutería POS'}</span>
          <div className="header-tasa">Tasa: {formatCurrency(tasa)}</div>
        </div>
        <div className="header-bottom">
          <input
            type="text"
            className="search-box"
            placeholder="Buscar producto..."
            value={searchTerm}
            onChange={(e) => onSearchChange(e.target.value)}
          />
          {stockAlerts && (stockAlerts.agotados > 0 || stockAlerts.pedidos > 0) && (
            <button
              className={`stock-badge ${stockAlerts.agotados > 0 ? 'stock-badge-danger' : 'stock-badge-warn'}`}
              onClick={onStockBadgeClick}
              aria-label={`Alerta de stock: ${stockAlerts.agotados} agotados, ${stockAlerts.pedidos} para pedir`}
              title={`${stockAlerts.agotados} agotado(s) · ${stockAlerts.pedidos} para pedir`}
            >
              {stockAlerts.agotados > 0 && (
                <span className="stock-badge-chip stock-badge-chip-danger">
                  <span className="stock-badge-icon">⛔</span>
                  <span className="stock-badge-count">{stockAlerts.agotados}</span>
                </span>
              )}
              {stockAlerts.pedidos > 0 && (
                <span className="stock-badge-chip stock-badge-chip-warn">
                  <span className="stock-badge-icon">⚠️</span>
                  <span className="stock-badge-count">{stockAlerts.pedidos}</span>
                </span>
              )}
            </button>
          )}
          {alertCount > 0 && (
            <button className="alert-badge" onClick={onAlertClick} aria-label="Alertas del sistema">
              <span className="alert-badge-count">{alertCount}</span>
            </button>
          )}
          <button
            className="cart-btn"
            onClick={() => setCartOpen(true)}
            aria-label={`Abrir carrito con ${cartCount} items`}
          >
            <span className="cart-icon">🛒</span>
            <span className="cart-count">{cartCount}</span>
          </button>
        </div>
      </header>

      {cartOpen && (
        <CartModal
          cart={cart}
          totals={{ totalUSD, totalBS }}
          onClose={() => setCartOpen(false)}
          onRemoveItem={(idx) => {
            onRemoveItem(idx)
          }}
          onEditItem={onEditItem}
          tasa={tasa}
        />
      )}
    </>
  )
}

export default Header
