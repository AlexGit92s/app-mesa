import { readFile, stat } from 'node:fs/promises'

const VERSION = 'v23.0'
const GRAPH = `https://graph.facebook.com/${VERSION}`

/**
 * Sube un reel a una página de Facebook con la API de Reels (3 pasos: start, subir, finish).
 * Por defecto queda como BORRADOR en la página; tú lo publicas desde Meta Business Suite
 * (ahí activas la etiqueta de IA). Revisa la versión de la API si Meta la retira.
 */
export async function subirReelFacebook(opts: {
  pageId: string
  token: string
  video: string
  descripcion: string
  estado: 'DRAFT' | 'PUBLISHED'
}): Promise<{ videoId: string }> {
  const inicio = await fetch(`${GRAPH}/${opts.pageId}/video_reels`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ upload_phase: 'start', access_token: opts.token })
  })
  const ini = (await inicio.json()) as { video_id?: string; upload_url?: string; error?: { message: string } }
  if (!ini.video_id || !ini.upload_url) throw new Error(`Facebook (start): ${ini.error?.message ?? inicio.status}`)

  const tam = (await stat(opts.video)).size
  const subida = await fetch(ini.upload_url, {
    method: 'POST',
    headers: { Authorization: `OAuth ${opts.token}`, offset: '0', file_size: String(tam) },
    body: await readFile(opts.video)
  })
  if (!subida.ok) throw new Error(`Facebook (subida): ${subida.status} ${(await subida.text()).slice(0, 200)}`)

  const fin = await fetch(`${GRAPH}/${opts.pageId}/video_reels`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      upload_phase: 'finish',
      video_id: ini.video_id,
      video_state: opts.estado,
      description: opts.descripcion,
      access_token: opts.token
    })
  })
  const f = (await fin.json()) as { success?: boolean; error?: { message: string } }
  if (!f.success) throw new Error(`Facebook (finish): ${f.error?.message ?? fin.status}`)
  return { videoId: ini.video_id }
}
