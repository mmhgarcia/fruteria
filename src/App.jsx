import { useState, useMemo, useEffect } from 'react'
import { useLocalStorage } from './hooks/useLocalStorage'
import { useApplicationSettings } from './hooks/useApplicationSettings'
import { useActiveExchangeRate } from './hooks/useActiveExchangeRate'
import Header from './components/Header'
import ProductGrid from './components/ProductGrid'
import Ticket from './components/Ticket'
import WeightModal from './components/WeightModal'
import PaymentModal from './components/PaymentModal'
import TicketPreview from './components/TicketPreview'
import SideMenu from './components/SideMenu'
import SettingsModal from './components/SettingsModal'
import PinPrompt from './components/PinPrompt'
import RamoSetup from './components/RamoSetup'
import TasaBcv from './features/TasaBcv/components/TasaBcv'
import SalesReportModal from './components/SalesReportModal'
import BestSellingProductsModal from './components/BestSellingProductsModal'
import DailyTicketsModal from './components/DailyTicketsModal'
import InventoryValuationModal from './features/inventory/components/InventoryValuationModal'
import DashboardModal from './components/DashboardModal'
import LogsViewerModal from './components/LogsViewerModal'
import Categories from './features/catalog/components/Categories'
import Products from './features/catalog/components/Products'
import RamosComerciales from './features/catalog/components/RamosComerciales'
import Inventory from './features/inventory/components/Inventory'
import StockAlertModal from './features/inventory/components/StockAlertModal'
import {
  addSystemLog,
  catalogUseCases,
  confirmSale,
  endAdminSession,
  getAlertReadAt,
  getAdminSession,
  getCatalogProducts,
  getUnreadAlertCount,
  inventoryUseCases,
  isAdminSessionActive,
  markAlertsRead,
  seedCatalogProducts,
  saveCatalogProduct,
  getCatalogCategories,
  seedCatalogCategories,
  saveCatalogCategory,
  startAdminSession,
  SYSTEM_LOG_TYPES,
} from './app/compositionRoot'
import { calcularTotales } from './utils/calcTotals'
import { calculateStockAlerts } from './features/inventory'
import { getRamoPorId } from './features/catalog/data/catalogRamos'
import { runAutoBackupIfDue } from './utils/backupService'
import './App.css'

function App() {
  const [cart, setCart] = useLocalStorage('fruteria-cart', [])
  const [tasa, setTasa] = useActiveExchangeRate()
  const [searchTerm, setSearchTerm] = useState('')
  const [currentFilter, setCurrentFilter] = useState('todos')
  const [selectedProduct, setSelectedProduct] = useState(null)
  const [paymentOpen, setPaymentOpen] = useState(false)
  const [previewOpen, setPreviewOpen] = useState(false)
  const [lastSale, setLastSale] = useState(null)
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const [backupInProgress, setBackupInProgress] = useState(false)
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [loadingProducts, setLoadingProducts] = useState(true)
  const [loadingCategories, setLoadingCategories] = useState(true)
  const [settings, setSettings] = useApplicationSettings({
    companyName: 'Frutería POS',
    companyAddress: '',
    companyContact: '',
    companyMobile: '',
    bgColor: '#4a8c5e',
    textColor: '#ffffff',
    ramoId: '',
    pin: '',
    sessionHoras: 8,
    sessionMinutos: 0,
    mostrarDashboardAlInicio: true,
  })
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [pinPromptOpen, setPinPromptOpen] = useState(false)
  const [pinPromptMode, setPinPromptMode] = useState('config')
  const [alertCount, setAlertCount] = useState(0)
  const [stockAlerts, setStockAlerts] = useState({ agotados: 0, pedidos: 0, sinDefinir: 0, total: 0, items: [] })
  const [sesionActiva, setSesionActiva] = useState(isAdminSessionActive)
  const [showTasa, setShowTasa] = useState(false)
  const [showSalesReport, setShowSalesReport] = useState(false)
  const [showBestSelling, setShowBestSelling] = useState(false)
  const [showDailyTickets, setShowDailyTickets] = useState(false)
  const [showInventoryValuation, setShowInventoryValuation] = useState(false)
  const [showLogs, setShowLogs] = useState(false)
  const [showCategories, setShowCategories] = useState(false)
  const [showProducts, setShowProducts] = useState(false)
  const [showRamos, setShowRamos] = useState(false)
  const [showInventory, setShowInventory] = useState(false)
  const [showDashboard, setShowDashboard] = useState(false)
  const [alertaStockVenta, setAlertaStockVenta] = useState(null)
  const [paymentSubmitting, setPaymentSubmitting] = useState(false)

  const [lastAlertReadAt, setLastAlertReadAt] = useState(getAlertReadAt)

  async function refreshAlertCount() {
    try {
      setAlertCount(await getUnreadAlertCount())
      return true
    } catch (error) {
      console.error('Error al actualizar el contador de alertas:', error)
      return false
    }
  }

  // Recalcula el resumen de stock (agotados/pedir) para el Header.
  // Usa el catálogo completo en IndexedDB (no filtrado por ramo) para que
  // las alertas sean visibles incluso si el filtro del grid difiere.
  async function refreshStockAlerts() {
    try {
      const all = await getCatalogProducts()
      const summary = calculateStockAlerts(all, settings.ramoId || ramoActivo)
      setStockAlerts(summary)
    } catch (e) {
      // silencio
    }
  }

  useEffect(() => {
    refreshAlertCount()
  }, [pinPromptOpen, lastAlertReadAt])

  useEffect(() => {
    if (settings.pin && !sesionActiva) {
      setPinPromptMode('login')
      setPinPromptOpen(true)
    }
  }, [settings.pin, sesionActiva])

  useEffect(() => {
    if (!settings.pin || !sesionActiva) return
    const session = getAdminSession()
    if (!session) {
      setSesionActiva(false)
      return
    }

    const timeout = window.setTimeout(() => {
      try {
        endAdminSession()
      } catch (error) {
        console.error('No se pudo limpiar la sesión vencida:', error)
      } finally {
        setSesionActiva(false)
      }
    }, Math.max(0, new Date(session.expiresAt).getTime() - Date.now()))

    return () => window.clearTimeout(timeout)
  }, [settings.pin, sesionActiva])

  const handleAlertBadgeClick = () => {
    if (settings.pin && !sesionActiva) {
      setPinPromptMode('config')
      setPinPromptOpen(true)
    } else {
      setSettingsOpen(true)
    }
  }

  // Abre Configuración: con PIN pedido solo si no hay sesión activa
  const abrirConfiguracion = () => {
    if (settings.pin && !sesionActiva) {
      setPinPromptMode('config')
      setPinPromptOpen(true)
    } else {
      setSettingsOpen(true)
    }
  }

  const handleLockNow = () => {
    endAdminSession()
    setSesionActiva(false)
  }

  const handleToggleDashboardInicio = (value) => {
    setSettings((prev) => ({ ...prev, mostrarDashboardAlInicio: value }))
  }

  // Click en el badge de stock: abre Inventario (con PIN si corresponde).
  const handleStockBadgeClick = () => {
    if (settings.pin && !sesionActiva) {
      setPinPromptMode('config')
      setPinPromptOpen(true)
    } else {
      setShowInventory(true)
    }
  }

  const handleAlertRead = async () => {
    const readAt = await markAlertsRead()
    setLastAlertReadAt(readAt)
    setAlertCount(0)
  }

  const handleRamoSeleccionado = async (ramo) => {
    try {
      await addSystemLog(SYSTEM_LOG_TYPES.INFO, 'Ramo comercial asignado', {
        ramoId: ramo.id,
        ramoName: ramo.name,
        timestamp: new Date().toISOString(),
      })
    } catch (error) {
      console.error('No se pudo registrar el cambio de ramo en los logs:', error)
    }
    setSettings((prev) => ({ ...prev, ramoId: ramo.id }))
    loadProducts(ramo.id)
    loadCategories(ramo.id)
    refreshStockAlerts()
  }

  const handleRamoAsignado = async (ramoId, ramoName) => {
    if (ramoId) {
      await handleRamoSeleccionado({ id: ramoId, name: ramoName })
      return
    }

    setSettings((prev) => ({ ...prev, ramoId: '' }))
    await loadProducts('fruteria')
    await loadCategories('fruteria')
    refreshStockAlerts()
  }

  // El ramo activo siempre disponible sin consultar BD
  const ramoActivo = settings.ramoId || 'fruteria'

  useEffect(() => {
    loadProducts()
    loadCategories()
    refreshAlertCount()
    refreshStockAlerts()
    // Backup automático (SPEC-001): si falta el respaldo del día previo, lo crea. Best-effort.
    runAutoBackupIfDue({
      onStart: () => setBackupInProgress(true),
    })
      .catch(() => {})
      .finally(() => setBackupInProgress(false))
    if ((!settings.pin || sesionActiva) && settings.mostrarDashboardAlInicio !== false) {
      setShowDashboard(true)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Aplica los colores del theme al :root del documento
  useEffect(() => {
    const root = document.documentElement
    root.style.setProperty('--header-bg', settings.bgColor)
    root.style.setProperty('--header-text', settings.textColor)
  }, [settings])

  async function loadProducts(ramoIdOverride) {
    try {
      setLoadingProducts(true)
      const ramoId = ramoIdOverride || ramoActivo
      const ramo = getRamoPorId(ramoId)
      if (ramo && (ramoIdOverride || settings.ramoId)) {
        await seedCatalogProducts(ramo.products)
        const allP = await getCatalogProducts()
        const desconocidos = allP.filter((p) => !p.ramo || !getRamoPorId(p.ramo))
        for (const p of desconocidos) {
          await saveCatalogProduct({ product: { ...p, ramo: ramo.id }, editingId: p.id })
        }
      }
      const list = await getCatalogProducts()
      setProducts(
        list
          .filter((p) => p.ramo === ramoId)
          .sort((a, b) => a.name.localeCompare(b.name))
      )
    } catch (error) {
      console.error('Error inicializando productos:', error)
    } finally {
      setLoadingProducts(false)
    }
  }

  async function loadCategories(ramoIdOverride) {
    try {
      setLoadingCategories(true)
      const ramoId = ramoIdOverride || ramoActivo
      const ramo = getRamoPorId(ramoId)
      if (ramo && (ramoIdOverride || settings.ramoId)) {
        await seedCatalogCategories(ramo.categories.map((c) => ({ ...c, ramo: ramo.id })))
        const all = await getCatalogCategories()
        const desconocidas = all.filter((c) => !c.ramo || !getRamoPorId(c.ramo))
        for (const c of desconocidas) {
          await saveCatalogCategory({ category: { ...c, ramo: ramo.id }, editingId: c.id })
        }
      }
      const list = await getCatalogCategories({ ramoId })
      setCategories(list)
    } catch (error) {
      console.error('Error inicializando categorías:', error)
    } finally {
      setLoadingCategories(false)
    }
  }

  const filteredProducts = useMemo(() => {
    let result = products
    if (currentFilter !== 'todos') {
      result = result.filter((p) => p.group === currentFilter)
    }
    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase()
      result = result.filter((p) => p.name.toLowerCase().includes(term))
    }
    return result
  }, [currentFilter, searchTerm, products])

  const totals = useMemo(() => calcularTotales(cart, tasa), [cart, tasa])

  const addToCart = (product, qty) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.id === product.id)
      if (existing) {
        const newQty = existing.qty + qty
        return prev.map((item) =>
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
        ...prev,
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
    setCart((prev) => prev.filter((_, i) => i !== index))
  }

  const editCartItem = (index, newQty) => {
    setCart((prev) =>
      prev.map((item, i) =>
        i === index
          ? { ...item, qty: newQty, totalUSD: newQty * item.price }
          : item
      )
    )
  }

  const clearCart = () => {
    if (cart.length === 0) return
    if (confirm('¿Vaciar el ticket?')) {
      setCart([])
    }
  }

  const completePayment = async (paymentData) => {
    if (paymentSubmitting) return
    setPaymentSubmitting(true)

    try {
      // Venta + descuento de stock en UNA transacción atómica.
      // Si algo falla, NADA se persiste y el carrito queda intacto.
      const { sale, saleId, faltantes, alertas } = await confirmSale({
        cart,
        tasa,
        paymentData,
      })

      // Solo acá (post-oncomplete) tocamos el carrito y mostramos ticket.
      setLastSale(sale)
      setCart([])
      setPaymentOpen(false)
      setPreviewOpen(true)

      // Refrescar productos en memoria (orden alfabético).
      const updatedProducts = (await getCatalogProducts())
        .filter((p) => p.ramo === ramoActivo)
        .sort((a, b) => a.name.localeCompare(b.name))
      setProducts(updatedProducts)
      await refreshStockAlerts()

      if (alertas.length > 0) {
        setAlertaStockVenta({ saleId, productos: alertas })
      }
      if (faltantes.length > 0) {
        console.warn('Items con stock insuficiente al cobrar:', faltantes)
      }

      // Log de alerta consolidado (best-effort, fuera de la tx).
      if (alertas.length > 0) {
        addSystemLog(SYSTEM_LOG_TYPES.ALERT, 'Stock por reponer tras venta', {
          saleId,
          productos: alertas.map((a) => ({
            id: a.id,
            name: a.name,
            estado: a.estado,
            stockNuevo: a.stockNuevo,
            stockAnterior: a.stockAnterior,
            stockMin: a.stockMin,
          })),
        }).catch((error) => console.error('No se pudo registrar la alerta de stock:', error))
      }
    } catch (error) {
      // La tx falló: carrito intacto, sin ticket, sin venta.
      console.error('Error guardando la venta:', error)
      alert(
        'No se pudo registrar la venta. Verifica el almacenamiento y reintenta.\n\n' +
        'El carrito se mantiene para que puedas cobrar de nuevo.'
      )
    } finally {
      setPaymentSubmitting(false)
    }
  }

  return (
    <div className="app">
      {backupInProgress && (
        <div className="backup-progress-bar" role="status" aria-live="polite">
          <span className="backup-progress-text">RESPALDO EN PROCESO...</span>
          <span className="backup-progress-track" aria-hidden="true">
            <span className="backup-progress-fill" />
          </span>
        </div>
      )}
      {!settings.ramoId && (
        <RamoSetup
          catalogUseCases={catalogUseCases}
          onSelect={handleRamoSeleccionado}
        />
      )}
      <SideMenu
        isOpen={isMenuOpen}
        onClose={() => setIsMenuOpen(false)}
        onOpen={() => setIsMenuOpen(true)}
        currentFilter={currentFilter}
        companyName={settings.companyName}
        onFilterChange={(filter) => {
          if (filter === 'config') {
            setIsMenuOpen(false)
            abrirConfiguracion()
          } else {
            setCurrentFilter(filter)
            setIsMenuOpen(false)
          }
        }}
        hasPin={!!settings.pin}
        sesionActiva={sesionActiva}
        onLockNow={handleLockNow}
        onOpenTasa={() => setShowTasa(true)}
        onOpenSalesReport={() => setShowSalesReport(true)}
        onOpenBestSelling={() => setShowBestSelling(true)}
        onOpenDailyTickets={() => setShowDailyTickets(true)}
        onOpenInventoryValuation={() => setShowInventoryValuation(true)}
        onOpenDashboard={() => setShowDashboard(true)}
        onOpenLogs={() => setShowLogs(true)}
        onOpenCategories={() => setShowCategories(true)}
        onOpenProducts={() => setShowProducts(true)}
        onOpenRamos={() => setShowRamos(true)}
        onOpenInventory={() => setShowInventory(true)}
      />
      <Header
        cartCount={totals.count}
        totalUSD={totals.totalUSD}
        totalBS={totals.totalBS}
        tasa={tasa}
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        onMenuToggle={() => setIsMenuOpen(true)}
        cart={cart}
        totals={totals}
        onRemoveItem={removeItem}
        companyName={settings.companyName}
        onEditItem={editCartItem}
        alertCount={alertCount}
        onAlertClick={handleAlertBadgeClick}
        stockAlerts={stockAlerts}
        onStockBadgeClick={handleStockBadgeClick}
      />
      <main className="main">
        {loadingProducts ? (
          <div className="products-loading">Cargando productos...</div>
        ) : (
          <ProductGrid
            products={filteredProducts}
            cart={cart}
            currentFilter={currentFilter}
            onFilterChange={setCurrentFilter}
            onSelectProduct={setSelectedProduct}
            tasa={tasa}
            categories={categories}
          />
        )}
        <Ticket
          cart={cart}
          totals={totals}
          onRemoveItem={removeItem}
          onClearCart={clearCart}
          onOpenPayment={() => setPaymentOpen(true)}
          onOpenPreview={() => setPreviewOpen(true)}
        />
      </main>

      {selectedProduct && (
        <WeightModal
          product={selectedProduct}
          tasa={tasa}
          onClose={() => setSelectedProduct(null)}
          onConfirm={(qty) => {
            addToCart(selectedProduct, qty)
            setSelectedProduct(null)
          }}
          maxQty={
            typeof selectedProduct.stock === 'number'
              ? Math.max(
                  0,
                  selectedProduct.stock -
                    cart.reduce((s, it) => (it.id === selectedProduct.id ? s + it.qty : s), 0)
                )
              : undefined
          }
        />
      )}

      {paymentOpen && (
        <PaymentModal
          totals={totals}
          tasa={tasa}
          onClose={() => setPaymentOpen(false)}
          onConfirm={completePayment}
          submitting={paymentSubmitting}
        />
      )}

      {previewOpen && (
        <TicketPreview
          sale={lastSale}
          cart={cart}
          totals={totals}
          tasa={tasa}
          onClose={() => setPreviewOpen(false)}
          companyName={settings.companyName}
        />
      )}

      {alertaStockVenta && (
        <StockAlertModal
          alerta={alertaStockVenta}
          onClose={() => setAlertaStockVenta(null)}
          onGoToInventory={() => {
            setAlertaStockVenta(null)
            setShowInventory(true)
          }}
        />
      )}

      {settingsOpen && (
        <SettingsModal
          settings={settings}
          catalogUseCases={catalogUseCases}
          onSave={setSettings}
          onLockNow={handleLockNow}
          onClose={() => setSettingsOpen(false)}
          onOpenTasa={() => {
            setSettingsOpen(false)
            setShowTasa(true)
          }}
          onOpenRamos={() => {
            setSettingsOpen(false)
            setShowRamos(true)
          }}
          onOpenCategories={() => {
            setSettingsOpen(false)
            setShowCategories(true)
          }}
          onOpenProducts={() => {
            setSettingsOpen(false)
            setShowProducts(true)
          }}
          onRefreshBackup={() => {
            loadProducts()
            loadCategories()
          }}
        />
      )}

      {showTasa && (
        <TasaBcv
          onClose={() => setShowTasa(false)}
          onTasaChange={setTasa}
        />
      )}

      {showSalesReport && (
        <SalesReportModal
          companyName={settings.companyName}
          onClose={() => setShowSalesReport(false)}
        />
      )}

      {showBestSelling && (
        <BestSellingProductsModal
          companyName={settings.companyName}
          onClose={() => setShowBestSelling(false)}
        />
      )}

      {showDailyTickets && (
        <DailyTicketsModal
          companyName={settings.companyName}
          tasa={tasa}
          onClose={() => setShowDailyTickets(false)}
        />
      )}

      {showInventoryValuation && (
        <InventoryValuationModal
          companyName={settings.companyName}
          ramoId={settings.ramoId}
          getInventoryValuation={inventoryUseCases.getInventoryValuation}
          onClose={() => setShowInventoryValuation(false)}
        />
      )}

      {showDashboard && (
        <DashboardModal
          ramoId={settings.ramoId}
          companyName={settings.companyName}
          mostrarAlInicio={settings.mostrarDashboardAlInicio !== false}
          onToggleInicio={handleToggleDashboardInicio}
          getInventoryValuation={inventoryUseCases.getInventoryValuation}
          onClose={() => setShowDashboard(false)}
        />
      )}

      {showLogs && (
        <LogsViewerModal
          onClose={() => setShowLogs(false)}
          onAlertRead={handleAlertRead}
          onLogsCleared={async () => {
            if (!(await refreshAlertCount())) {
              throw new Error('No se pudo actualizar el contador de alertas')
            }
          }}
        />
      )}

      {showCategories && (
        <Categories
          catalogUseCases={catalogUseCases}
          ramoId={ramoActivo}
          onClose={() => {
            setShowCategories(false)
            loadCategories()
          }}
        />
      )}

      {showRamos && (
        <RamosComerciales
          catalogUseCases={catalogUseCases}
          ramoEmpresaId={settings.ramoId}
          onRamoAsignado={handleRamoAsignado}
          onClose={() => {
            setShowRamos(false)
            loadProducts()
            loadCategories()
          }}
        />
      )}

      {showProducts && (
        <Products
          catalogUseCases={catalogUseCases}
          ramoId={ramoActivo}
          tasa={tasa}
          onClose={() => {
            setShowProducts(false)
            loadProducts()
          }}
        />
      )}

      {showInventory && (
        <Inventory
          inventoryUseCases={inventoryUseCases}
          onClose={() => {
            setShowInventory(false)
            loadProducts()
            refreshStockAlerts()
          }}
          ramoId={settings.ramoId}
        />
      )}

      {pinPromptOpen && (
        <PinPrompt
          pin={settings.pin}
          mode={pinPromptMode}
          required={pinPromptMode === 'login'}
          onSuccess={({ upgradedPin } = {}) => {
            try {
              if (upgradedPin) {
                setSettings((previous) => ({ ...previous, pin: upgradedPin }))
              }
              startAdminSession(settings.sessionHoras ?? 8, settings.sessionMinutos ?? 0)
              setSesionActiva(true)
              setPinPromptOpen(false)
              if (pinPromptMode === 'config') {
                setSettingsOpen(true)
              }
            } catch (error) {
              console.error('No se pudo iniciar la sesión administrativa:', error)
              window.alert(`No se pudo iniciar la sesión: ${error.message}`)
            }
          }}
          onClose={() => setPinPromptOpen(false)}
        />
      )}
    </div>
  )
}

export default App
