import { randomUUID } from 'node:crypto'
import { existsSync } from 'node:fs'
import { puedePublicar, revisarReel, type ConfigReglas } from '@shared/reglas'
import type { Ajustes, Mesa, Reel, ResultadoRegla } from '@shared/types'
import { subirReelFacebook } from './facebook'
import { subirShortYouTube } from './youtube'

export type Red = 'facebook' | 'youtube'

export interface Borrador {
  token: string
  red: Red
  video: string
  texto: string
  titulo: string
  modo: string
  reglas: ResultadoRegla[]
  bloqueado: boolean
  vence: number
}

const pendientes = new Map<string, Borrador>()

/**
 * Paso 1: arma lo que se va a publicar y corre el chequeo de reglas.
 * Nada sale a la red aquí. La ventana muestra este resumen y tú confirmas.
 */
export function prepararPublicacion(red: Red, video: string, reel: Reel, mesa: Mesa, cfg: ConfigReglas): Borrador {
  const g = reel.guion
  const reglas = revisarReel(reel, mesa, cfg)
  if (!existsSync(video)) reglas.unshift({ id: 'video', nivel: 'error', mensaje: `No encuentro el video: ${video}` })
  const texto = g ? `${g.publicacion.texto}\n\n${g.publicacion.hashtags.map((h) => (h.startsWith('#') ? h : `#${h}`)).join(' ')}` : ''
  const b: Borrador = {
    token: randomUUID(),
    red,
    video,
    texto,
    titulo: g?.titulo ?? reel.id,
    modo: red === 'facebook' ? 'Borrador en tu página (lo publicas tú desde Meta Business Suite)' : 'Privado en tu canal',
    reglas,
    bloqueado: !puedePublicar(reglas),
    vence: Date.now() + 10 * 60_000
  }
  pendientes.set(b.token, b)
  return b
}

/** Paso 2: solo con el token de la confirmación que tú diste en la ventana, una vez y antes de 10 minutos. */
export async function confirmarPublicacion(token: string, a: Ajustes, reel: Reel): Promise<string> {
  const b = pendientes.get(token)
  pendientes.delete(token)
  if (!b || b.vence < Date.now()) throw new Error('La confirmación venció. Vuelve a revisar y confirmar.')
  if (b.bloqueado) throw new Error('El chequeo de reglas tiene errores. Corrígelos antes de subir.')
  if (b.red === 'facebook') {
    if (!a.facebookPageId || !a.facebookPageToken) throw new Error('Falta conectar la página de Facebook en Accesos.')
    const r = await subirReelFacebook({ pageId: a.facebookPageId, token: a.facebookPageToken, video: b.video, descripcion: b.texto, estado: 'DRAFT' })
    return `Subido a Facebook como borrador (video ${r.videoId}). Publícalo desde Meta Business Suite y activa la etiqueta de IA.`
  }
  if (!a.youtubeRefreshToken) throw new Error('Falta conectar YouTube en Accesos.')
  const r = await subirShortYouTube({
    clientId: a.youtubeClientId, clientSecret: a.youtubeClientSecret, refreshToken: a.youtubeRefreshToken,
    video: b.video, titulo: b.titulo, descripcion: b.texto, privacidad: 'private',
    hechoConIA: reel.usaIA.imagenes || reel.usaIA.voz
  })
  return `Subido a YouTube como privado (video ${r.videoId}). Cámbialo a público desde YouTube Studio cuando quieras.`
}
