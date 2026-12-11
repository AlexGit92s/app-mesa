import { describe, expect, it, vi } from 'vitest'
vi.mock('electron', () => ({}))
import { esquemaGuion, validarGuion } from '../src/main/ai/esquema'
import { guion } from './fixture'

describe('esquema del guion', () => {
  it('es estricto: todo obligatorio y sin propiedades extra', () => {
    const s = esquemaGuion() as { required: string[]; additionalProperties: boolean; properties: Record<string, { items?: { required?: string[]; additionalProperties?: boolean } }> }
    expect(s.additionalProperties).toBe(false)
    expect(s.required).toContain('escenas')
    expect(s.properties.escenas.items?.additionalProperties).toBe(false)
    expect(s.properties.escenas.items?.required).toContain('kit')
    expect(JSON.stringify(s)).not.toContain('"default"')
  })

  it('valida una respuesta, también dentro de ```json', () => {
    expect(validarGuion('```json\n' + JSON.stringify(guion) + '\n```').titulo).toBe(guion.titulo)
    expect(() => validarGuion('{"titulo": 1}')).toThrow()
  })
})
