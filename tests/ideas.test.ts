import { describe, expect, it } from 'vitest'
import { ideaComoPedido, leerIdeas, promptIdeas } from '../src/shared/ideas'
import { mesa } from './fixture'

describe('ideas', () => {
  it('lee el JSON aunque venga en un bloque de código con texto alrededor', () => {
    const r = leerIdeas('Claro:\n```json\n{"mensaje":"Van tres","ideas":[{"titulo":"A","gancho":"g","resumen":"r"},{"titulo":"B"}]}\n```\nSaludos')
    expect(r.mensaje).toBe('Van tres')
    expect(r.ideas.map((i) => i.titulo)).toEqual(['A', 'B'])
    expect(r.ideas[1].gancho).toBe('')
  })

  it('si no hay JSON devuelve el texto como mensaje, sin ideas', () => {
    expect(leerIdeas('No entendí, ¿de qué tema?')).toEqual({ mensaje: 'No entendí, ¿de qué tema?', ideas: [] })
  })

  it('el prompt lleva la conversación y pide solo JSON', () => {
    const p = promptIdeas(mesa, [{ quien: 'tu', texto: 'algo de cartas' }, { quien: 'ia', texto: '1. La carta' }])
    expect(p).toContain('EDITOR: algo de cartas')
    expect(p).toContain('TÚ: 1. La carta')
    expect(p).toContain('Responde SOLO con un objeto JSON')
  })

  it('la idea aceptada pasa al guionista con título, gancho y resumen', () => {
    expect(ideaComoPedido({ titulo: 'T', gancho: 'G', resumen: 'R' })).toBe('T\n\nGancho: G\n\nR')
  })
})
