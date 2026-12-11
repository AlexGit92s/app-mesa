import { duracionEstimada, indiceDeAncla, tiempoDeAncla, tiemposEstimados, type Palabra } from './guion'
import type { GuionReel, Mesa } from './types'

export interface EscenaTimeline {
  src: string
  start: number
  motion: string
  transition: string
  ancla: string
  overlay?: string
}

export interface Timeline {
  page: string
  voiceSeconds: number
  tiemposReales: boolean
  hookText: { lines: string[]; from: number; to: number }
  music: { src: string; volume: number }[]
  duckMusicUnderVoice: boolean
  scenes: EscenaTimeline[]
  golpes: { start: number; tipo: 'golpe' | 'salto'; frase: string }[]
  endCard: { pregunta: string }
}

/**
 * Plan de edición para Remotion. Con words.json usa los tiempos reales de la voz;
 * sin él, estima. La skill motor siempre vuelve a anclar los cortes a la voz.
 */
export function construirTimeline(g: GuionReel, mesa: Mesa, palabras?: Palabra[], vozSegundos?: number): Timeline {
  const estimados = tiemposEstimados(g.guion)
  const reales = Boolean(palabras && palabras.length)
  let cursor = 0

  const inicioDeLinea = (texto: string, i: number): number => {
    if (!reales) return estimados[i]
    const t = tiempoDeAncla(texto, palabras!, cursor)
    return t ?? estimados[i]
  }

  const scenes: EscenaTimeline[] = g.escenas.map((e) => {
    let start: number
    if (reales) {
      const idx = indiceDeAncla(e.ancla, palabras!, cursor)
      start = idx >= 0 ? palabras![idx].inicio : NaN
      if (idx >= 0) cursor = idx
    } else {
      const linea = g.guion.findIndex((l) => l.texto.toLowerCase().includes(e.ancla.toLowerCase().slice(0, 18)))
      start = linea >= 0 ? estimados[linea] : NaN
    }
    return {
      src: `images/${String(e.numero).padStart(2, '0')}.png`,
      start: Number.isFinite(start) ? Math.round(start * 100) / 100 : -1,
      motion: e.movimiento || 'push-in',
      transition: e.transicion || 'cut',
      ancla: e.ancla,
      ...(e.kit ? { overlay: e.kit } : {})
    }
  })

  // Escenas sin tiempo: se reparten entre la anterior y la siguiente.
  for (let i = 0; i < scenes.length; i++) {
    if (scenes[i].start >= 0) continue
    const prev = i > 0 ? scenes[i - 1].start : 0
    const next = scenes.slice(i + 1).find((s) => s.start >= 0)?.start ?? prev + 3
    scenes[i].start = Math.round(((prev + next) / 2) * 100) / 100
  }

  cursor = 0
  const golpes = g.guion
    .map((l, i) => ({ l, i }))
    .filter(({ l }) => l.marca !== 'ninguna')
    .map(({ l, i }) => ({ start: Math.round(inicioDeLinea(l.texto, i) * 100) / 100, tipo: l.marca as 'golpe' | 'salto', frase: l.texto }))

  const voz = vozSegundos ?? (reales ? palabras![palabras!.length - 1].fin : duracionEstimada(g.guion))

  return {
    page: mesa.pagina || mesa.nombre,
    voiceSeconds: Math.round(voz * 10) / 10,
    tiemposReales: reales,
    hookText: { lines: g.gancho.lineas, from: 0, to: 3.5 },
    music: [{ src: 'music.mp3', volume: 0.22 }],
    duckMusicUnderVoice: true,
    scenes,
    golpes,
    endCard: { pregunta: g.preguntaFinal }
  }
}
