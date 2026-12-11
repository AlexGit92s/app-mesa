import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { puedePublicar, revisarReel, type ConfigReglas } from '../src/shared/reglas'
import { guion, mesa, reelCon } from './fixture'

const cfg: ConfigReglas = JSON.parse(readFileSync('rules/reglas.json', 'utf8'))

describe('chequeo de reglas', () => {
  it('bloquea si usa IA y no confirmaste la etiqueta', () => {
    const r = revisarReel(reelCon(), mesa, cfg)
    expect(r.find((x) => x.id === 'etiqueta-ia')?.nivel).toBe('error')
    expect(puedePublicar(r)).toBe(false)
  })

  it('pasa con etiqueta confirmada y recursos con licencia', () => {
    const r = revisarReel(reelCon({
      etiquetaIAConfirmada: true,
      recursos: [{ archivo: 'music.mp3', tipo: 'musica', origen: 'licenciado', licencia: 'Epidemic', atribucion: '' }]
    }), mesa, cfg)
    expect(puedePublicar(r)).toBe(true)
    expect(r.find((x) => x.id === 'licencias')?.nivel).toBe('ok')
  })

  it('recurso de origen desconocido es error', () => {
    const r = revisarReel(reelCon({ etiquetaIAConfirmada: true, recursos: [{ archivo: 'x.mp4', tipo: 'video', origen: 'desconocido', licencia: '', atribucion: '' }] }), mesa, cfg)
    expect(puedePublicar(r)).toBe(false)
  })

  it('avisa cebo de interacción, duración corta y reglas propias', () => {
    const g = { ...guion, publicacion: { ...guion.publicacion, texto: 'Comenta SI si crees en esto' } }
    const r = revisarReel(reelCon({ guion: g, vozSegundos: 8, etiquetaIAConfirmada: true }), mesa, cfg)
    expect(r.some((x) => x.id === 'cebo')).toBe(true)
    expect(r.find((x) => x.id === 'duracion')?.nivel).toBe('aviso')
    expect(r.some((x) => x.mensaje.includes('Sin nombres reales'))).toBe(true)
  })
})
