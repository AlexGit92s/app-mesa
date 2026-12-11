import { createReadStream, existsSync, statSync } from 'node:fs'
import { extname, resolve, sep } from 'node:path'
import { Readable } from 'node:stream'

const TIPOS: Record<string, string> = {
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp',
  '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.m4a': 'audio/mp4', '.mp4': 'video/mp4'
}

/** Ruta real de mesa://espacio/<ruta relativa>, o null si sale de la carpeta de trabajo o no es un tipo permitido. */
export function rutaDeUrlMesa(url: string, carpeta: string): string | null {
  let u: URL
  try { u = new URL(url) } catch { return null }
  if (u.protocol !== 'mesa:' || u.hostname !== 'espacio') return null
  const partes = u.pathname.split('/').filter(Boolean).map((p) => decodeURIComponent(p))
  if (!partes.length || partes.some((p) => p === '..' || p.includes('/') || p.includes('\\'))) return null
  const base = resolve(carpeta)
  const ruta = resolve(base, ...partes)
  if (!ruta.startsWith(base + sep)) return null
  if (!TIPOS[extname(ruta).toLowerCase()]) return null
  return ruta
}

/** Sirve un archivo de la carpeta de trabajo, con soporte de rangos para que el audio se pueda adelantar. */
export function servirArchivoMesa(req: Request, carpeta: string): Response {
  const ruta = rutaDeUrlMesa(req.url, carpeta)
  if (!ruta || !existsSync(ruta) || !statSync(ruta).isFile()) return new Response('No encontrado', { status: 404 })
  const tam = statSync(ruta).size
  const cab: Record<string, string> = {
    'Content-Type': TIPOS[extname(ruta).toLowerCase()],
    'Accept-Ranges': 'bytes',
    'Access-Control-Allow-Origin': '*',
    'Cache-Control': 'no-cache'
  }
  const rango = /bytes=(\d*)-(\d*)/.exec(req.headers.get('range') ?? '')
  if (rango && (rango[1] || rango[2])) {
    const ini = rango[1] ? Number(rango[1]) : Math.max(0, tam - Number(rango[2]))
    const fin = rango[1] && rango[2] ? Math.min(Number(rango[2]), tam - 1) : tam - 1
    if (ini >= tam || ini > fin) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${tam}` } })
    const cuerpo = Readable.toWeb(createReadStream(ruta, { start: ini, end: fin })) as ReadableStream
    return new Response(cuerpo, { status: 206, headers: { ...cab, 'Content-Range': `bytes ${ini}-${fin}/${tam}`, 'Content-Length': String(fin - ini + 1) } })
  }
  const cuerpo = Readable.toWeb(createReadStream(ruta)) as ReadableStream
  return new Response(cuerpo, { status: 200, headers: { ...cab, 'Content-Length': String(tam) } })
}
