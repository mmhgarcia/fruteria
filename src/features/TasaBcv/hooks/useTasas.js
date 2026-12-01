import { useEffect, useState } from 'react'
import {
  addExchangeRate,
  deleteExchangeRate,
  getExchangeRates,
  updateExchangeRate,
} from '../../../app/compositionRoot'

export function useTasas() {
  const [tasas, setTasas] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [message, setMessage] = useState('')

  const loadTasas = async () => {
    try {
      setLoading(true)
      setError(null)
      const list = await getExchangeRates()
      setTasas(list)
    } catch (err) {
      setError(err.message)
      return false
    } finally {
      setLoading(false)
    }
    return true
  }

  useEffect(() => {
    loadTasas()
  }, [])

  const showMessage = (text) => {
    setMessage(text)
    setTimeout(() => setMessage(''), 3000)
  }

  const create = async (data) => {
    try {
      await addExchangeRate(data)
      await loadTasas()
      showMessage('✅ Nueva tasa agregada')
      return { success: true }
    } catch (err) {
      setError(err.message)
      showMessage('❌ Error al guardar')
      return { success: false, error: err.message }
    }
  }

  const update = async (id, data) => {
    try {
      await updateExchangeRate(id, data)
      await loadTasas()
      showMessage('✅ Registro actualizado')
      return { success: true }
    } catch (err) {
      setError(err.message)
      showMessage('❌ Error al actualizar')
      return { success: false, error: err.message }
    }
  }

  const remove = async (id) => {
    if (!window.confirm('¿Deseas eliminar este registro de forma permanente?')) return { success: false }
    try {
      await deleteExchangeRate(id)
      await loadTasas()
      showMessage('✅ Registro eliminado')
      return { success: true }
    } catch (err) {
      setError(err.message)
      showMessage('❌ Error al eliminar')
      return { success: false, error: err.message }
    }
  }

  return {
    tasas,
    loading,
    error,
    message,
    loadTasas,
    create,
    update,
    remove,
  }
}
