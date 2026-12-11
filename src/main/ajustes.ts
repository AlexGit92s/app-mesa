import { app, safeStorage } from 'electron'
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { AJUSTES_POR_DEFECTO, CAMPOS_SECRETOS, type Ajustes } from '@shared/types'

/** Variables de .env que llenan un ajuste si en la app está vacío. */
const DESDE_ENV: Partial<Record<keyof Ajustes, string>> = {
  anthropicApiKey: 'ANTHROPIC_API_KEY',
  openaiApiKey: 'OPENAI_API_KEY',
  openaiModelo: 'OPENAI_MODEL',
  claudeModelo: 'CLAUDE_MODEL',
  elevenlabsApiKey: 'ELEVENLABS_API_KEY',
  elevenlabsVozId: 'ELEVENLABS_VOICE_ID',
  facebookPageId: 'FACEBOOK_PAGE_ID',
  facebookPageToken: 'FACEBOOK_PAGE_TOKEN',
  youtubeClientId: 'YOUTUBE_CLIENT_ID',
  youtubeClientSecret: 'YOUTUBE_CLIENT_SECRET',
  youtubeRefreshToken: 'YOUTUBE_REFRESH_TOKEN',
  carpetaTrabajo: 'MESA_CARPETA',
  remotionCarpeta: 'MESA_REMOTION'
}

function archivo(): string {
  return join(app.getPath('userData'), 'ajustes.json')
}

function leerEnv(): Record<string, string> {
  const out: Record<string, string> = {}
  for (const ruta of [join(process.cwd(), '.env'), join(app.getAppPath(), '.env')]) {
    if (!existsSync(ruta)) continue
    for (const linea of readFileSync(ruta, 'utf8').split(/\r?\n/)) {
      const m = linea.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/)
      if (m && !(m[1] in out)) out[m[1]] = m[2].replace(/^["']|["']$/g, '')
    }
  }
  return { ...out, ...Object.fromEntries(Object.entries(process.env).filter(([, v]) => v) as [string, string][]) }
}

function cifrar(v: string): string {
  if (!v) return ''
  return safeStorage.isEncryptionAvailable() ? 'enc:' + safeStorage.encryptString(v).toString('base64') : 'txt:' + v
}

function descifrar(v: string): string {
  if (!v) return ''
  if (v.startsWith('enc:')) return safeStorage.decryptString(Buffer.from(v.slice(4), 'base64'))
  if (v.startsWith('txt:')) return v.slice(4)
  return v
}

let cache: Ajustes | null = null

export function leerAjustes(): Ajustes {
  if (cache) return cache
  let guardado: Partial<Record<keyof Ajustes, unknown>> = {}
  if (existsSync(archivo())) {
    try { guardado = JSON.parse(readFileSync(archivo(), 'utf8')) } catch { guardado = {} }
  }
  const a: Ajustes = { ...AJUSTES_POR_DEFECTO }
  for (const k of Object.keys(a) as (keyof Ajustes)[]) {
    if (!(k in guardado)) continue
    const v = guardado[k]
    ;(a as unknown as Record<string, unknown>)[k] = CAMPOS_SECRETOS.includes(k) ? descifrar(String(v ?? '')) : v
  }
  const env = leerEnv()
  for (const [k, nombre] of Object.entries(DESDE_ENV) as [keyof Ajustes, string][]) {
    if (!a[k] && env[nombre]) (a as unknown as Record<string, unknown>)[k] = env[nombre]
  }
  if (!a.carpetaTrabajo) a.carpetaTrabajo = join(homedir(), 'MesaStudio')
  mkdirSync(a.carpetaTrabajo, { recursive: true })
  cache = a
  return a
}

export function guardarAjustes(cambios: Partial<Ajustes>): Ajustes {
  const a = { ...leerAjustes(), ...cambios }
  const disco: Record<string, unknown> = {}
  for (const k of Object.keys(a) as (keyof Ajustes)[]) {
    disco[k] = CAMPOS_SECRETOS.includes(k) ? cifrar(String(a[k] ?? '')) : a[k]
  }
  mkdirSync(app.getPath('userData'), { recursive: true })
  writeFileSync(archivo(), JSON.stringify(disco, null, 2), { mode: 0o600 })
  cache = a
  mkdirSync(a.carpetaTrabajo, { recursive: true })
  return a
}

/** Versión para la ventana: los secretos van tapados, solo se sabe si están puestos. */
export function ajustesParaVentana(): Record<string, unknown> {
  const a = leerAjustes()
  const out: Record<string, unknown> = { ...a }
  for (const k of CAMPOS_SECRETOS) out[k] = a[k] ? `••••${String(a[k]).slice(-4)}` : ''
  return out
}
