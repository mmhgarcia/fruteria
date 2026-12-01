import { useState, useRef, useEffect } from 'react'
import {
  addSystemLog,
  blockPinAttempts,
  getPinBlockUntil,
  PIN_CONFIG,
  SYSTEM_LOG_TYPES,
  verifyAdminPin,
} from '../app/compositionRoot'
import './PinPrompt.css'

const KEYS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['', '0', '⌫'],
]

export default function PinPrompt({ pin, mode = 'config', required = false, onSuccess, onClose }) {
  const [digits, setDigits] = useState([])
  const [error, setError] = useState(false)
  const [systemError, setSystemError] = useState('')
  const [shake, setShake] = useState(false)
  const [failedAttempts, setFailedAttempts] = useState(0)
  const [bloqueadoHasta, setBloqueadoHasta] = useState(getPinBlockUntil)
  const ref = useRef(null)
  const loggedRef = useRef(false)

  // Detecta si el PIN almacenado ya está hasheado (64 chars hex) o es texto plano
  const isHashed = pin && /^[0-9a-f]{64}$/.test(pin)
  // Longitud real del PIN (solo se sabe si es texto plano)
  const pinLength = isHashed ? 6 : (pin ? pin.length : 4)

  useEffect(() => {
    ref.current?.focus()
  }, [])

  // Cuenta regresiva del bloqueo por fuerza bruta
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    if (!bloqueadoHasta) return
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [bloqueadoHasta])

  useEffect(() => {
    if (bloqueadoHasta && bloqueadoHasta <= new Date()) {
      setBloqueadoHasta(null)
      setFailedAttempts(0)
      loggedRef.current = false
      setSystemError('')
    }
  }, [now, bloqueadoHasta])

  const segundosRestantes = bloqueadoHasta
    ? Math.max(0, Math.ceil((bloqueadoHasta - new Date()) / 1000))
    : 0

  const handleKey = async (key) => {
    if (bloqueadoHasta) return
    if (key === '⌫') {
      setDigits((prev) => prev.slice(0, -1))
      setError(false)
      setSystemError('')
      return
    }
    if (digits.length >= 6) return
    const next = [...digits, key]
    setDigits(next)
    setError(false)
    setSystemError('')

    // Auto-check al alcanzar la longitud esperada
    if (next.length >= Math.min(pinLength, 4)) {
      const entered = next.join('')
      let verification
      try {
        verification = await verifyAdminPin(pin, entered)
      } catch (verificationError) {
        setSystemError(`No se pudo verificar el PIN: ${verificationError.message}`)
        return
      }
      if (verification.valid) {
        setDigits([])
        setFailedAttempts(0)
        loggedRef.current = false
        try {
          await onSuccess?.({ upgradedPin: verification.upgradedPin })
        } catch (successError) {
          setSystemError(`No se pudo completar el acceso: ${successError.message}`)
        }
        return
      }
      // PIN incorrecto → mostrar error si ya completó todos los dígitos
      if (next.length === pinLength || next.length === 6) {
        const newFailed = failedAttempts + 1
        setFailedAttempts(newFailed)
        setError(true)
        setShake(true)

        // Tres fallos generan una alerta y bloqueo persistente.
        if (newFailed >= PIN_CONFIG.MAX_INTENTOS) {
          const errors = []
          if (!loggedRef.current) {
            loggedRef.current = true
            try {
              await addSystemLog(SYSTEM_LOG_TYPES.ALERT, 'Acceso no autorizado - 3 intentos fallidos de PIN', {
                failedAttempts: newFailed,
                timestamp: new Date().toISOString(),
                userAgent: navigator.userAgent,
                mode,
              })
            } catch (logError) {
              errors.push(`No se pudo registrar la alerta: ${logError.message}`)
            }
          }
          try {
            setBloqueadoHasta(blockPinAttempts())
          } catch (blockError) {
            const fallbackUntil = new Date(Date.now() + PIN_CONFIG.BLOQUEO_MINUTOS * 60 * 1000)
            setBloqueadoHasta(fallbackUntil)
            errors.push(`No se pudo guardar el bloqueo: ${blockError.message}`)
          }
          if (errors.length > 0) setSystemError(errors.join(' '))
          setDigits([])
          setError(false)
          setShake(false)
          setFailedAttempts(0)
          return
        }

        setTimeout(() => {
          setDigits([])
          setShake(false)
        }, 600)
      }
    }
  }

  const handleClose = () => {
    if (required) return
    setFailedAttempts(0)
    loggedRef.current = false
    onClose()
  }

  const displayLen = pinLength
  const display = digits.join('').padEnd(displayLen, '○')

  return (
    <div className="modal-overlay pin-overlay" onClick={handleClose}>
      <div className="pin-prompt" onClick={(e) => e.stopPropagation()}>
        <div className="pin-prompt-header">
          <span className="pin-prompt-icon">🔒</span>
          <h2>{mode === 'login' ? 'Inicio de sesión' : 'Acceso a Configuración'}</h2>
          {!required && (
            <button className="pin-prompt-close" onClick={handleClose} aria-label="Cerrar">
              ✕
            </button>
          )}
        </div>

        <div className="pin-prompt-body">
          <p className="pin-prompt-desc">
            {mode === 'login' ? 'Ingrese su PIN para continuar' : 'Ingrese el PIN de administrador'}
          </p>

          {bloqueadoHasta ? (
            <>
              <div className="pin-blocked">
                🔒 Demasiados intentos fallidos
              </div>
              <div className="pin-blocked-countdown">
                Intente de nuevo en {Math.floor(segundosRestantes / 60)}:{String(segundosRestantes % 60).padStart(2, '0')}
              </div>
            </>
          ) : (
            <>
              <div className={`pin-display ${shake ? 'shake' : ''} ${error ? 'error' : ''}`}>
                {display.split('').map((ch, i) => (
                  <span key={i} className={`pin-dot ${ch !== '○' ? 'filled' : ''}`}>
                    {ch === '○' ? '○' : '●'}
                  </span>
                ))}
              </div>

              {error && <p className="pin-error">PIN incorrecto</p>}

              <div className="pin-keypad">
                {KEYS.map((row, ri) => (
                  <div key={ri} className="pin-keypad-row">
                    {row.map((key) =>
                      key === '' ? (
                        <span key="empty" className="pin-key-placeholder" />
                      ) : (
                        <button
                          key={key}
                          className={`pin-key ${key === '⌫' ? 'pin-key-backspace' : ''}`}
                          onClick={() => handleKey(key)}
                          aria-label={key === '⌫' ? 'Borrar' : key}
                        >
                          {key === '⌫' ? '⌫' : key}
                        </button>
                      )
                    )}
                  </div>
                ))}
              </div>
            </>
          )}
          {systemError && <p className="pin-error" role="alert">{systemError}</p>}
        </div>
      </div>
    </div>
  )
}
