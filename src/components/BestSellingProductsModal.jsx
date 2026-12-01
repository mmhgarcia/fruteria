import { useState, useRef, useEffect } from 'react'
import { getBestSellingReport } from '../app/compositionRoot'
import { calcularRango, rangoAIntervalo } from '../utils/dateRange'
import { formatCurrency, formatQty } from '../utils/format'
import {
  exportarBestSellingPDF,
  descargarBestSellingPDF,
  compartirBestSellingPDF,
} from '../utils/pdfExport'
import './BestSellingProductsModal.css'

// ═══════════════════════════════════════════════════════════
// 🏆 Productos Más Vendidos — Ranking por cantidad vendida.
// ═══════════════════════════════════════════════════════════

const PRESETS = ['Hoy', 'Semana', 'Mes']
const TOP_POR_PAGINA = 10
const MEDALLAS = ['🥇', '🥈', '🥉']

export default function BestSellingProductsModal({ onClose, companyName }) {
  const rangoInicial = calcularRango('Hoy')
  const [fechaDesde, setFechaDesde] = useState(rangoInicial.desde)
  const [fechaHasta, setFechaHasta] = useState(rangoInicial.hasta)
  const [presetActivo, setPresetActivo] = useState('Hoy')
  const [pagina, setPagina] = useState(1)
  const [reporte, setReporte] = useState({
    ranking: [],
    totalProductos: 0,
    totalUnidades: 0,
    totalIngresos: 0,
    top1: undefined,
  })
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const modalRef = useRef(null)

  useEffect(() => {
    if (modalRef.current) {
      modalRef.current.scrollTop = 0
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    const cargar = async () => {
      setCargando(true)
      setError('')
      try {
        const { start, end } = rangoAIntervalo(fechaDesde, fechaHasta)
        const result = await getBestSellingReport({ start, end })
        if (cancelled) return
        setReporte(result)
        setPagina(1)
      } catch (loadError) {
        if (!cancelled) setError(loadError.message || 'Error al cargar el ranking')
      } finally {
        if (!cancelled) setCargando(false)
      }
    }
    cargar()
    return () => {
      cancelled = true
    }
  }, [fechaDesde, fechaHasta])

  const { ranking, totalProductos, totalUnidades, totalIngresos, top1 } = reporte

  const totalPaginas = Math.max(1, Math.ceil(ranking.length / TOP_POR_PAGINA))
  const paginaSegura = Math.min(pagina, totalPaginas)
  const rankingPagina = ranking.slice(
    (paginaSegura - 1) * TOP_POR_PAGINA,
    paginaSegura * TOP_POR_PAGINA
  )

  const offsetRanking = (paginaSegura - 1) * TOP_POR_PAGINA

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal bsp-modal" ref={modalRef} onClick={(e) => e.stopPropagation()}>

        {/* ── HEADER ── */}
        <div className="modal-header">
          <div className="bsp-header-top">
            <span className="modal-icon">🏆</span>
            <h2>Productos Más Vendidos</h2>
            <button className="btn-cancel" onClick={onClose}>✕</button>
          </div>
          <div className="bsp-pdf-bar">
            <span className="bsp-pdf-label">PDF:</span>
            <button className="btn-action" onClick={() => exportarBestSellingPDF({ companyName, desde: fechaDesde, hasta: fechaHasta, modalidad: presetActivo, reporte })}>VER</button>
            <button className="btn-action" onClick={() => compartirBestSellingPDF({ companyName, desde: fechaDesde, hasta: fechaHasta, modalidad: presetActivo, reporte })}>COMPARTIR</button>
            <button className="btn-action" onClick={() => descargarBestSellingPDF({ companyName, desde: fechaDesde, hasta: fechaHasta, modalidad: presetActivo, reporte })}>DESCARGAR</button>
          </div>
        </div>

        {/* ── FILTROS ── */}
        <div className="bsp-filtros">
          <div className="bsp-filtros-fechas">
            <label>
              <span>Desde</span>
              <input
                type="date"
                value={fechaDesde}
                onChange={(e) => { setFechaDesde(e.target.value); setPresetActivo('Personalizado') }}
                className="bsp-input-fecha"
              />
            </label>
            <label>
              <span>Hasta</span>
              <input
                type="date"
                value={fechaHasta}
                onChange={(e) => { setFechaHasta(e.target.value); setPresetActivo('Personalizado') }}
                className="bsp-input-fecha"
              />
            </label>
          </div>
          <div className="bsp-presets">
            {PRESETS.map((p) => (
              <button
                key={p}
                className={`bsp-preset-btn ${presetActivo === p ? 'active' : ''}`}
                onClick={() => {
                  setPresetActivo(p)
                  const rango = calcularRango(p)
                  if (rango) {
                    setFechaDesde(rango.desde)
                    setFechaHasta(rango.hasta)
                  }
                }}
              >
                {p}
              </button>
            ))}
          </div>
        </div>

        {/* ── TARJETAS DE RESUMEN ── */}
        <div className="bsp-resumen">
          <div className="bsp-tarjeta">
            <span className="bsp-tarjeta-icono">📦</span>
            <div className="bsp-tarjeta-info">
              <span className="bsp-tarjeta-label">Productos vendidos</span>
              <span className="bsp-tarjeta-valor">{totalProductos}</span>
            </div>
          </div>
          <div className="bsp-tarjeta">
            <span className="bsp-tarjeta-icono">🔢</span>
            <div className="bsp-tarjeta-info">
              <span className="bsp-tarjeta-label">Unidades totales</span>
              <span className="bsp-tarjeta-valor">{formatQty(totalUnidades, 'unidad')}</span>
            </div>
          </div>
          <div className="bsp-tarjeta">
            <span className="bsp-tarjeta-icono">💵</span>
            <div className="bsp-tarjeta-info">
              <span className="bsp-tarjeta-label">Ingresos USD</span>
              <span className="bsp-tarjeta-valor">${formatCurrency(totalIngresos)}</span>
            </div>
          </div>
        </div>

        {cargando && <div className="bsp-cargando">Cargando ventas…</div>}
        {!cargando && error && <div className="bsp-cargando">{error}</div>}

        {!cargando && !error && ranking.length === 0 && (
          <div className="bsp-vacio">Sin ventas en el período seleccionado</div>
        )}

        {/* ── RANKING ── */}
        {!cargando && !error && ranking.length > 0 && (
          <>
            {top1 && paginaSegura === 1 && (
              <div className="bsp-podium">
                <div className="bsp-podium-card">
                  <span className="bsp-podium-medalla">🥇</span>
                  <span className="bsp-podium-icon">{top1.icon}</span>
                  <div className="bsp-podium-info">
                    <span className="bsp-podium-label">Producto estrella</span>
                    <span className="bsp-podium-name">{top1.nombre}</span>
                  </div>
                  <div className="bsp-podium-stats">
                    <span className="bsp-podium-cant">{formatQty(top1.cant, top1.um)} {top1.um}</span>
                    <span className="bsp-podium-usd">${formatCurrency(top1.totalUSD)}</span>
                  </div>
                </div>
              </div>
            )}

            <div className="bsp-ranking">
              <div className="bsp-ranking-header">
                <span className="bsp-col-rank">#</span>
                <span className="bsp-col-prod">Producto</span>
                <span className="bsp-col-cant">Cantidad</span>
                <span className="bsp-col-total">Ingresos</span>
              </div>
              {rankingPagina.map((p, idx) => {
                const posicion = offsetRanking + idx + 1
                const esPodio = posicion <= 3
                return (
                  <div key={p.nombre} className={`bsp-row ${esPodio ? 'podium' : ''}`}>
                    <span className="bsp-col-rank">
                      {esPodio ? MEDALLAS[posicion - 1] : `#${posicion}`}
                    </span>
                    <span className="bsp-col-prod">
                      <span className="bsp-row-icon">{p.icon}</span>
                      <span className="bsp-row-name">{p.nombre}</span>
                    </span>
                    <span className="bsp-col-cant">
                      {formatQty(p.cant, p.um)} <small>{p.um}</small>
                    </span>
                    <span className="bsp-col-total">${formatCurrency(p.totalUSD)}</span>
                  </div>
                )
              })}
            </div>

            <div className="bsp-paginacion">
              <button className="bsp-page-btn" onClick={() => setPagina(Math.max(1, paginaSegura - 1))} disabled={paginaSegura <= 1}>← Anterior</button>
              <span className="bsp-page-info">Página {paginaSegura} de {totalPaginas}</span>
              <button className="bsp-page-btn" onClick={() => setPagina(Math.min(totalPaginas, paginaSegura + 1))} disabled={paginaSegura >= totalPaginas}>Siguiente →</button>
            </div>
          </>
        )}

      </div>
    </div>
  )
}
