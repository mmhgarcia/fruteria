import { useEffect, useState } from 'react'
import { CATALOGO_RAMOS } from '../features/catalog/data/catalogRamos'
import './RamoSetup.css'

export default function RamoSetup({ onSelect, catalogUseCases }) {
  const { getCatalogRamos, seedCatalogRamos } = catalogUseCases
  const [ramos, setRamos] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [retry, setRetry] = useState(0)

  useEffect(() => {
    let active = true

    async function loadRamos() {
      setLoading(true)
      setLoadError('')
      try {
        await seedCatalogRamos(CATALOGO_RAMOS)
        const storedRamos = await getCatalogRamos()
        if (active) {
          setRamos(
            storedRamos
              .filter((ramo) => ramo.activo !== false)
              .sort((a, b) => a.name.localeCompare(b.name))
          )
        }
      } catch (error) {
        if (active) setLoadError(error.message)
      } finally {
        if (active) setLoading(false)
      }
    }

    loadRamos()
    return () => {
      active = false
    }
  }, [catalogUseCases, retry, seedCatalogRamos, getCatalogRamos])

  return (
    <div className="ramo-setup">
      <div className="ramo-setup-card">
        <h1 className="ramo-setup-title">Bienvenido</h1>
        <p className="ramo-setup-subtitle">
          Selecciona el ramo al que se dedica tu negocio. Esta configuración se realiza una sola vez.
        </p>
        {loading ? (
          <p role="status">Cargando ramos comerciales...</p>
        ) : loadError ? (
          <div role="alert">
            <p>No se pudieron cargar los ramos: {loadError}</p>
            <button type="button" onClick={() => setRetry((current) => current + 1)}>
              Reintentar
            </button>
          </div>
        ) : ramos.length === 0 ? (
          <p role="alert">No hay ramos comerciales activos disponibles.</p>
        ) : (
          <div className="ramo-setup-grid">
            {ramos.map((ramo) => (
              <button
                key={ramo.id}
                className="ramo-setup-btn"
                onClick={() => onSelect(ramo)}
              >
                <span className="ramo-setup-icon">{ramo.icon || '🏪'}</span>
                <span className="ramo-setup-name">{ramo.name}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
