import type { Mesa } from './types'

export interface Idea {
  titulo: string
  gancho: string
  resumen: string
}

export interface TurnoIdeas {
  quien: 'tu' | 'ia'
  texto: string
}

export interface RespuestaIdeas {
  mensaje: string
  ideas: Idea[]
}

/** Prompt para la lluvia de ideas: la IA propone, conversa y espera a que aceptes una. */
export function promptIdeas(mesa: Mesa, conversacion: TurnoIdeas[]): string {
  const estilo = mesa.estilo.trim() ? `\nGuía de estilo de la página (resumen para tener el tono):\n${mesa.estilo.trim().slice(0, 4000)}\n` : ''
  const charla = conversacion.length
    ? conversacion.map((t) => `${t.quien === 'tu' ? 'EDITOR' : 'TÚ'}: ${t.texto}`).join('\n')
    : 'EDITOR: Proponme ideas para el próximo reel.'
  return `Eres el jefe de contenido de la página "${mesa.pagina || mesa.nombre}". Haces reels verticales narrados de unos ${mesa.duracionObjetivoSeg} segundos, en ${mesa.idioma}.
${estilo}
Tu trabajo ahora es solo pensar ideas con el editor, no escribir el guion.
- Propón de 3 a 5 ideas distintas entre sí. Cada una con un título corto, la primera frase que diría la voz (gancho) y un resumen de 2 o 3 frases.
- Si el editor comenta o pide cambios, responde a lo que dijo y ajusta las ideas.
- Si la idea es ficción o recreación, no la vendas como noticia verificada.
- Nada de cebo de interacción.

Conversación hasta ahora:
${charla}

Responde SOLO con un objeto JSON, sin texto antes ni después, con esta forma:
{"mensaje": "lo que le dices al editor en una o dos frases", "ideas": [{"titulo": "...", "gancho": "...", "resumen": "..."}]}`
}

/** Saca el JSON de ideas de la respuesta de la IA, aunque venga con texto o bloque de código alrededor. */
export function leerIdeas(texto: string): RespuestaIdeas {
  const limpio = texto.replace(/```(?:json)?/gi, '')
  const ini = limpio.indexOf('{')
  const fin = limpio.lastIndexOf('}')
  if (ini >= 0 && fin > ini) {
    try {
      const d = JSON.parse(limpio.slice(ini, fin + 1)) as { mensaje?: unknown; ideas?: unknown }
      const ideas = Array.isArray(d.ideas)
        ? d.ideas
            .map((x) => x as Record<string, unknown>)
            .filter((x) => x && typeof x.titulo === 'string')
            .map((x) => ({ titulo: String(x.titulo), gancho: String(x.gancho ?? ''), resumen: String(x.resumen ?? '') }))
        : []
      return { mensaje: typeof d.mensaje === 'string' ? d.mensaje : '', ideas }
    } catch {
      /* cae al texto plano */
    }
  }
  return { mensaje: texto.trim(), ideas: [] }
}

/** Lo que se le pasa al guionista cuando aceptas una idea. */
export function ideaComoPedido(idea: Idea): string {
  return `${idea.titulo}\n\nGancho: ${idea.gancho}\n\n${idea.resumen}`
}
