import type { GuionReel, LineaGuion, Mesa } from './types'

/** Palabras por segundo de una narración en español a ritmo de reel. Solo para estimar antes de tener la voz. */
export const PALABRAS_POR_SEGUNDO = 2.6

export function slug(texto: string, max = 40): string {
  return texto
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
    .slice(0, max).replace(/-+$/g, '') || 'reel'
}

export function contarPalabras(texto: string): number {
  return texto.trim().split(/\s+/).filter(Boolean).length
}

/** Texto que se manda a ElevenLabs: sin marcas de edición, con etiquetas de emoción y nombres de personajes fuera. */
export function textoParaVoz(guion: LineaGuion[]): string {
  return guion
    .map((l) => {
      const emocion = l.emocion.trim() ? `[${l.emocion.trim()}] ` : ''
      return `${emocion}${l.texto.trim()}`
    })
    .join('\n\n')
}

/** Inicio estimado (segundos) de cada línea, por número de palabras. Se reemplaza por los tiempos reales de la voz. */
export function tiemposEstimados(guion: LineaGuion[]): number[] {
  const tiempos: number[] = []
  let t = 0
  for (const l of guion) {
    tiempos.push(Math.round(t * 10) / 10)
    t += contarPalabras(l.texto) / PALABRAS_POR_SEGUNDO + 0.35
  }
  return tiempos
}

export function duracionEstimada(guion: LineaGuion[]): number {
  const palabras = guion.reduce((n, l) => n + contarPalabras(l.texto), 0)
  return Math.round((palabras / PALABRAS_POR_SEGUNDO + guion.length * 0.35) * 10) / 10
}

function mmss(seg: number): string {
  const m = Math.floor(seg / 60)
  const s = Math.floor(seg % 60)
  return `${m}:${String(s).padStart(2, '0')}`
}

/** script.md: el archivo que lee la consola (Claude CLI) y la skill motor. */
export function construirScriptMd(g: GuionReel, mesa: Mesa): string {
  const tiempos = tiemposEstimados(g.guion)
  const lineasGuion = g.guion
    .map((l, i) => {
      const marca = l.marca === 'golpe' ? '[GOLPE] ' : l.marca === 'salto' ? '[SALTO] ' : ''
      const quien = l.hablante && l.hablante.toUpperCase() !== 'NARRADOR' ? `${l.hablante.toUpperCase()}: ` : ''
      const emocion = l.emocion ? `[${l.emocion}] ` : ''
      return `[${mmss(tiempos[i])}] ${quien}${emocion}${marca}${l.texto}`
    })
    .join('\n\n')

  const golpes = g.guion
    .map((l, i) => ({ l, t: tiempos[i] }))
    .filter(({ l }) => l.marca !== 'ninguna')
    .map(({ l, t }) => `- ${mmss(t)} · ${l.marca.toUpperCase()} · "${l.texto.split(/\s+/).slice(0, 6).join(' ')}"`)
    .join('\n') || '- (sin golpes ni saltos)'

  const escenas = g.escenas
    .map((e) => `${String(e.numero).padStart(2, '0')} · ancla: "${e.ancla}" · ${e.movimiento} · ${e.transicion}${e.kit ? ` · kit: ${e.kit}` : ''}`)
    .join('\n')

  return `# ${g.titulo} · ${mesa.nombre}

## Publicación
${g.publicacion.texto}

${g.publicacion.hashtags.map((h) => (h.startsWith('#') ? h : `#${h}`)).join(' ')}

(Al publicar: activa la etiqueta de contenido hecho con IA.)

## Texto del gancho (cuadro 0)
${g.gancho.lineas.join('\n')}

## Guion (tiempos estimados; los reales salen de words.json)
${lineasGuion}

## Guion limpio para ElevenLabs
${textoParaVoz(g.guion)}

## Golpes y saltos (edición)
${golpes}

## Escenas
${escenas}

## Portada
Arriba: ${g.portada.arriba}
Abajo: ${g.portada.abajo}

## Pregunta final
${g.preguntaFinal}
`
}

/** flow-prompts.md: avatares, música y una escena por imagen, listo para pegar en Flow. */
export function construirFlowMd(g: GuionReel): string {
  const avatares = g.personajes
    .map((p, i) => `A${i + 1} – ${p.nombre.toUpperCase()}\n${p.descripcionVisual}`)
    .join('\n\n')
  const escenas = g.escenas
    .map((e) => `### ${String(e.numero).padStart(2, '0')} · ${e.ancla}\n${e.promptImagen}`)
    .join('\n\n')
  return `# ${g.titulo} · Prompts para Google Flow

ANTES DE GENERAR: formato vertical 9:16.

## Música
${g.musica.prompt}

## Avatares (guárdalos como ingrediente con el nombre en mayúsculas)
${avatares || '(sin personajes)'}

## Escenas
${escenas}
`
}

export interface Palabra { palabra: string; inicio: number; fin: number }

/** Convierte el alignment por caracteres de ElevenLabs en tiempos por palabra (words.json). */
export function palabrasDesdeAlignment(a: {
  characters: string[]
  character_start_times_seconds: number[]
  character_end_times_seconds: number[]
}): Palabra[] {
  const palabras: Palabra[] = []
  let actual = ''
  let inicio = 0
  let fin = 0
  let dentroEtiqueta = false
  for (let i = 0; i < a.characters.length; i++) {
    const c = a.characters[i]
    if (c === '[') { dentroEtiqueta = true; continue }
    if (c === ']') { dentroEtiqueta = false; continue }
    if (dentroEtiqueta) continue
    if (/\s/.test(c)) {
      if (actual) palabras.push({ palabra: actual, inicio, fin })
      actual = ''
      continue
    }
    if (!actual) inicio = a.character_start_times_seconds[i]
    actual += c
    fin = a.character_end_times_seconds[i]
  }
  if (actual) palabras.push({ palabra: actual, inicio, fin })
  return palabras
}

function normalizar(p: string): string {
  return p.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9ñ]/g, '')
}

/** Busca en words.json el segundo donde empieza un ancla (primeras palabras de una frase). */
/** Índice de la palabra donde empieza el ancla (primeras 4 palabras), o -1. */
export function indiceDeAncla(ancla: string, palabras: Palabra[], desde = 0): number {
  const objetivo = ancla.split(/\s+/).map(normalizar).filter(Boolean).slice(0, 4)
  if (!objetivo.length) return -1
  const norm = palabras.map((p) => normalizar(p.palabra))
  for (let i = Math.max(0, desde); i <= norm.length - objetivo.length; i++) {
    if (objetivo.every((w, k) => norm[i + k] === w)) return i
  }
  return -1
}

export function tiempoDeAncla(ancla: string, palabras: Palabra[], desde = 0): number | null {
  const i = indiceDeAncla(ancla, palabras, desde)
  return i >= 0 ? palabras[i].inicio : null
}
