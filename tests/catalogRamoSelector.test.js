import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import RamoSelector from '../src/features/catalog/components/RamoSelector'

describe('RamoSelector', () => {
  it('renders the injected ramo list sorted without mutating its input', () => {
    const ramos = [
      { id: 'zeta', name: 'Zeta', activo: true },
      { id: 'alfa', name: 'Alfa', activo: false },
    ]

    const markup = renderToStaticMarkup(
      React.createElement(RamoSelector, {
        value: 'zeta',
        onChange: () => {},
        ramos,
      })
    )

    expect(markup.indexOf('Alfa')).toBeLessThan(markup.indexOf('Zeta'))
    expect(markup).toContain('disabled=""')
    expect(ramos[0].id).toBe('zeta')
  })
})
