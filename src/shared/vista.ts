import { tiemposEstimados, type Palabra } from './guion'
import type { Timeline } from './timeline'
import type { GuionReel } from './types'

export const FPS = 30
export const SEG_FINAL = 3

export interface EscenaVista {
  numero: number
  src: string | null
  ancla: string
  desde: number
  hasta: number
  movimiento: string
  transicion: string
}

export interface PropsVista {
  [k: string]: unknown
  pagina: string
  voz: string | null
  musica: string | null
  duracionFrames: number
  escenas: EscenaVista[]
  golpes: { frame: number; tipo: 'golpe' | 'salto' }[]
  gancho: { lineas: string[]; hasta: number }
  subtitulos: { texto: string; desde: number; hasta: number }[]
  final: { pregunta: string; desde: number }
  tiemposReales: boolean
}

/** Busca la imagen de la escena n en images/: "03-loquesea.png", "03.png", "3.jpg"… */
export function imagenDeEscena(numero: number, archivos: string[]): string | null {
  const dos = String(numero).padStart(2, '0')
  const re = new RegExp(`^0*${numero}(?:[-_. ]|$)`)
  return archivos.find((f) => f.startsWith(`${dos}-`) || f.startsWith(`${dos}.`) || f.startsWith(`${dos}_`)) ?? archivos.find((f) => re.test(f)) ?? null
}

/** Subtítulos de hasta 3 palabras; corta antes si la palabra cierra frase. */
export function agruparSubtitulos(palabras: Palabra[], max = 3): { texto: string; inicio: number; fin: number }[] {
  const out: { texto: string; inicio: number; fin: number }[] = []
  let grupo: Palabra[] = []
  const cerrar = () => {
    if (!grupo.length) return
    out.push({ texto: grupo.map((p) => p.palabra).join(' '), inicio: grupo[0].inicio, fin: grupo[grupo.length - 1].fin })
    grupo = []
  }
  for (const p of palabras) {
    grupo.push(p)
    if (grupo.length >= max || /[.!?…,;:]$/.test(p.palabra)) cerrar()
  }
  cerrar()
  return out
}

/** Sin words.json: reparte las palabras de cada línea de forma pareja dentro del tiempo estimado de la línea. */
export function palabrasEstimadas(g: GuionReel, voz: number): Palabra[] {
  const ini = tiemposEstimados(g.guion)
  const out: Palabra[] = []
  g.guion.forEach((l, i) => {
    const desde = ini[i]
    const hasta = i + 1 < ini.length ? ini[i + 1] : voz
    const ws = l.texto.split(/\s+/).filter(Boolean)
    const paso = ws.length ? Math.max(0.05, (hasta - desde) / ws.length) : 0
    ws.forEach((w, j) => out.push({ palabra: w, inicio: desde + j * paso, fin: desde + (j + 1) * paso }))
  })
  return out
}

/**
 * Datos para la vista previa: cada imagen entra cuando la voz dice su ancla,
 * [GOLPE] y [SALTO] marcan destellos y cortes a negro, y al final queda la pregunta.
 */
export function armarVista(opts: {
  guion: GuionReel
  timeline: Timeline
  imagenes: string[]
  url: (archivo: string) => string
  palabras?: Palabra[]
  voz: boolean
  musica: boolean
}): PropsVista {
  const { guion: g, timeline: t } = opts
  const f = (s: number) => Math.max(0, Math.round(s * FPS))
  const vozSeg = Math.max(1, t.voiceSeconds)
  const total = f(vozSeg + SEG_FINAL)
  const orden = [...t.scenes.map((s, i) => ({ s, e: g.escenas[i] }))].sort((a, b) => a.s.start - b.s.start)
  const escenas: EscenaVista[] = orden.map(({ s, e }, i) => {
    const archivo = imagenDeEscena(e.numero, opts.imagenes)
    const desde = i === 0 ? 0 : f(s.start)
    const hasta = i + 1 < orden.length ? f(orden[i + 1].s.start) : f(vozSeg)
    return { numero: e.numero, src: archivo ? opts.url(`images/${archivo}`) : null, ancla: e.ancla, desde, hasta: Math.max(desde + 1, hasta), movimiento: s.motion, transicion: s.transition }
  })
  const palabras = opts.palabras?.length ? opts.palabras : palabrasEstimadas(g, vozSeg)
  return {
    pagina: t.page,
    voz: opts.voz ? opts.url('voice.mp3') : null,
    musica: opts.musica ? opts.url('music.mp3') : null,
    duracionFrames: total,
    escenas,
    golpes: t.golpes.map((x) => ({ frame: f(x.start), tipo: x.tipo })),
    gancho: { lineas: t.hookText.lines, hasta: f(t.hookText.to) },
    subtitulos: agruparSubtitulos(palabras).map((s) => ({ texto: s.texto, desde: f(s.inicio), hasta: Math.max(f(s.inicio) + 1, f(s.fin)) })),
    final: { pregunta: t.endCard.pregunta, desde: f(vozSeg) },
    tiemposReales: t.tiemposReales
  }
}
