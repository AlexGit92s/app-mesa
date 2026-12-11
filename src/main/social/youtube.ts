import { shell } from 'electron'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { readFile, stat } from 'node:fs/promises'

const ALCANCE = 'https://www.googleapis.com/auth/youtube.upload'

/** Conecta YouTube con OAuth de app de escritorio (loopback). Devuelve el refresh token para guardarlo cifrado. */
export async function conectarYouTube(clientId: string, clientSecret: string): Promise<string> {
  const { codigo, redirect } = await new Promise<{ codigo: string; redirect: string }>((resolve, reject) => {
    const srv = createServer((req, res) => {
      const u = new URL(req.url ?? '/', 'http://127.0.0.1')
      const code = u.searchParams.get('code')
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
      res.end(code ? '<p>Listo. Ya puedes volver a Mesa Studio.</p>' : '<p>No se recibió el permiso.</p>')
      srv.close()
      code ? resolve({ codigo: code, redirect }) : reject(new Error(u.searchParams.get('error') ?? 'Sin código'))
    })
    let redirect = ''
    srv.listen(0, '127.0.0.1', () => {
      redirect = `http://127.0.0.1:${(srv.address() as AddressInfo).port}`
      const url = new URL('https://accounts.google.com/o/oauth2/v2/auth')
      url.searchParams.set('client_id', clientId)
      url.searchParams.set('redirect_uri', redirect)
      url.searchParams.set('response_type', 'code')
      url.searchParams.set('scope', ALCANCE)
      url.searchParams.set('access_type', 'offline')
      url.searchParams.set('prompt', 'consent')
      shell.openExternal(url.toString())
    })
    setTimeout(() => { srv.close(); reject(new Error('Se acabó el tiempo para dar permiso.')) }, 5 * 60_000)
  })
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ code: codigo, client_id: clientId, client_secret: clientSecret, redirect_uri: redirect, grant_type: 'authorization_code' })
  })
  const t = (await res.json()) as { refresh_token?: string; error_description?: string }
  if (!t.refresh_token) throw new Error(`Google no devolvió refresh token: ${t.error_description ?? res.status}`)
  return t.refresh_token
}

async function tokenDeAcceso(clientId: string, clientSecret: string, refresh: string): Promise<string> {
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: clientId, client_secret: clientSecret, refresh_token: refresh, grant_type: 'refresh_token' })
  })
  const t = (await res.json()) as { access_token?: string; error_description?: string }
  if (!t.access_token) throw new Error(`YouTube: ${t.error_description ?? res.status}`)
  return t.access_token
}

/** Sube un Short con subida reanudable. Por defecto queda privado. */
export async function subirShortYouTube(opts: {
  clientId: string
  clientSecret: string
  refreshToken: string
  video: string
  titulo: string
  descripcion: string
  privacidad: 'private' | 'unlisted' | 'public'
  hechoConIA: boolean
}): Promise<{ videoId: string }> {
  const token = await tokenDeAcceso(opts.clientId, opts.clientSecret, opts.refreshToken)
  const tam = (await stat(opts.video)).size
  const meta = {
    snippet: { title: opts.titulo.slice(0, 100), description: opts.descripcion },
    // containsSyntheticMedia: aviso de contenido alterado o sintético de YouTube.
    status: { privacyStatus: opts.privacidad, selfDeclaredMadeForKids: false, containsSyntheticMedia: opts.hechoConIA }
  }
  const ini = await fetch('https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json; charset=UTF-8',
      'X-Upload-Content-Length': String(tam),
      'X-Upload-Content-Type': 'video/mp4'
    },
    body: JSON.stringify(meta)
  })
  const destino = ini.headers.get('location')
  if (!destino) throw new Error(`YouTube (inicio): ${ini.status} ${(await ini.text()).slice(0, 200)}`)
  const up = await fetch(destino, { method: 'PUT', headers: { 'Content-Type': 'video/mp4' }, body: await readFile(opts.video) })
  const v = (await up.json()) as { id?: string; error?: { message: string } }
  if (!v.id) throw new Error(`YouTube (subida): ${v.error?.message ?? up.status}`)
  return { videoId: v.id }
}
