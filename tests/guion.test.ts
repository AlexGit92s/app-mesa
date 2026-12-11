import { describe, expect, it } from 'vitest'
import { construirFlowMd, construirScriptMd, palabrasDesdeAlignment, slug, textoParaVoz, tiempoDeAncla } from '../src/shared/guion'
import { guion, mesa } from './fixture'

describe('guion', () => {
  it('slug sin acentos', () => {
    expect(slug('¿Quién mandó ESE dinero?')).toBe('quien-mando-ese-dinero')
  })

  it('texto para la voz lleva emociones y no marcas ni nombres', () => {
    const t = textoParaVoz(guion.guion)
    expect(t).toContain('[dramatic] La carta llegó')
    expect(t).not.toContain('GOLPE')
    expect(t).not.toContain('EMPLEADO:')
  })

  it('script.md trae marcas de edición, hablantes y etiqueta de IA', () => {
    const md = construirScriptMd(guion, mesa)
    expect(md).toContain('[GOLPE] La carta llegó')
    expect(md).toContain('[SALTO] Al día siguiente')
    expect(md).toContain('EMPLEADO: [nervous]')
    expect(md).toContain('etiqueta de contenido hecho con IA')
    expect(md).toContain('#Misterio #Historias')
  })

  it('flow-prompts.md lista avatares y escenas', () => {
    const md = construirFlowMd(guion)
    expect(md).toContain('A1 – MARTA')
    expect(md).toContain('### 03 · Esa carta nunca')
  })

  it('alignment de ElevenLabs a palabras, sin etiquetas de emoción', () => {
    const texto = '[sad] Hola mundo'
    const chars = [...texto]
    const p = palabrasDesdeAlignment({
      characters: chars,
      character_start_times_seconds: chars.map((_, i) => i * 0.1),
      character_end_times_seconds: chars.map((_, i) => i * 0.1 + 0.1)
    })
    expect(p.map((x) => x.palabra)).toEqual(['Hola', 'mundo'])
    expect(p[0].inicio).toBeCloseTo(0.6)
  })

  it('encuentra el tiempo de un ancla ignorando acentos', () => {
    const palabras = ['La', 'carta', 'llego', 'tarde'].map((w, i) => ({ palabra: w, inicio: i, fin: i + 0.9 }))
    expect(tiempoDeAncla('carta llegó', palabras)).toBe(1)
    expect(tiempoDeAncla('no existe', palabras)).toBeNull()
  })
})
