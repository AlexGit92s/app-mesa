import { describe, expect, it } from 'vitest'
import { construirTimeline } from '../src/shared/timeline'
import { guion, mesa } from './fixture'

describe('timeline', () => {
  it('estimado: una escena por imagen, en orden y con overlay del kit', () => {
    const t = construirTimeline(guion, mesa)
    expect(t.tiemposReales).toBe(false)
    expect(t.scenes).toHaveLength(3)
    expect(t.scenes[0]).toMatchObject({ src: 'images/01.png', start: 0, overlay: 'headline' })
    expect(t.scenes[1].start).toBeGreaterThan(t.scenes[0].start)
    expect(t.golpes.map((g) => g.tipo)).toEqual(['golpe', 'salto'])
  })

  it('con words.json usa los tiempos reales', () => {
    const texto = guion.guion.map((l) => l.texto).join(' ')
    const palabras = texto.split(/\s+/).map((w, i) => ({ palabra: w.replace(/[.,]/g, ''), inicio: i * 0.5, fin: i * 0.5 + 0.4 }))
    const t = construirTimeline(guion, mesa, palabras)
    expect(t.tiemposReales).toBe(true)
    const idxMarta = palabras.findIndex((p) => p.palabra === 'Marta')
    expect(t.scenes[1].start).toBe(palabras[idxMarta].inicio)
    expect(t.voiceSeconds).toBeCloseTo(palabras.at(-1)!.fin, 1)
  })
})
