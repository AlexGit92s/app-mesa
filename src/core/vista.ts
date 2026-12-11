import { copyFileSync, cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import { construirTimeline } from '@shared/timeline'
import type { Mesa, Reel } from '@shared/types'
import { armarVista, imagenDeEscena, type PropsVista } from '@shared/vista'
import { leerPalabras } from './espacio'

const ES_IMAGEN = /\.(png|jpe?g|webp)$/i

/** Qué archivos tiene ya el reel. */
export function archivosDelReel(ruta: string) {
  const imgs = existsSync(join(ruta, 'images')) ? readdirSync(join(ruta, 'images')).filter((f) => ES_IMAGEN.test(f)).sort() : []
  const video = ['out/reel.mp4', 'out/video.mp4', 'reel.mp4'].map((f) => join(ruta, f)).find((f) => existsSync(f)) ?? null
  return {
    voz: existsSync(join(ruta, 'voice.mp3')),
    palabras: existsSync(join(ruta, 'words.json')),
    musica: existsSync(join(ruta, 'music.mp3')),
    imagenes: imgs,
    video
  }
}

/** Dirección mesa:// de un archivo del reel. La app solo sirve archivos dentro de la carpeta de trabajo. */
export function urlMesa(carpeta: string, ruta: string, archivo: string): string {
  const rel = relative(carpeta, join(ruta, archivo)).split(sep).map(encodeURIComponent).join('/')
  return `mesa://espacio/${rel}`
}

/** Datos de la vista previa de un reel, más un resumen de lo que falta. */
export function vistaDelReel(carpeta: string, ruta: string, reel: Reel, mesa: Mesa): { props: PropsVista; resumen: ResumenVista } {
  if (!reel.guion) throw new Error('Este reel no tiene guion.')
  const archivos = archivosDelReel(ruta)
  const palabras = leerPalabras(ruta)
  const timeline = construirTimeline(reel.guion, mesa, palabras, reel.vozSegundos ?? undefined)
  const props = armarVista({
    guion: reel.guion, timeline, imagenes: archivos.imagenes, palabras,
    voz: archivos.voz, musica: archivos.musica, url: (a) => urlMesa(carpeta, ruta, a)
  })
  const sinImagen = reel.guion.escenas.filter((e) => !imagenDeEscena(e.numero, archivos.imagenes)).map((e) => e.numero)
  return {
    props,
    resumen: {
      segundos: Math.round((props.duracionFrames / 30) * 10) / 10,
      escenas: reel.guion.escenas.length,
      escenasSinImagen: sinImagen,
      voz: archivos.voz,
      tiemposReales: props.tiemposReales,
      musica: archivos.musica
    }
  }
}

export interface ResumenVista {
  segundos: number
  escenas: number
  escenasSinImagen: number[]
  voz: boolean
  tiemposReales: boolean
  musica: boolean
}

/**
 * Copia los archivos del reel a public/mesa/<reel>/ de tu proyecto Remotion, para abrirlo con tu propio kit.
 * No toca tus componentes: solo agrega esa carpeta.
 */
export function llevarAProyectoRemotion(proyecto: string, ruta: string, reel: Reel): { destino: string; copiados: string[] } {
  if (!existsSync(join(proyecto, 'package.json'))) throw new Error('Esa carpeta no parece un proyecto Remotion (no tiene package.json).')
  const destino = join(proyecto, 'public', 'mesa', reel.id)
  mkdirSync(destino, { recursive: true })
  const copiados: string[] = []
  for (const f of ['voice.mp3', 'words.json', 'music.mp3', 'timeline.json', 'script.md', 'kit.json']) {
    if (existsSync(join(ruta, f))) { copyFileSync(join(ruta, f), join(destino, f)); copiados.push(f) }
  }
  if (existsSync(join(ruta, 'images'))) { cpSync(join(ruta, 'images'), join(destino, 'images'), { recursive: true }); copiados.push('images/') }
  writeFileSync(join(destino, 'LEEME.md'), `Archivos del reel ${reel.id} copiados por Mesa Studio.\nEn Remotion úsalos con staticFile('mesa/${reel.id}/voice.mp3'), etc.\nLos cortes están en timeline.json y los tiempos de cada palabra en words.json.\n`)
  return { destino, copiados }
}
