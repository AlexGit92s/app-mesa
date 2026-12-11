import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { DIR_CONFIG } from './espacio'

/**
 * Puente local con la app abierta. La app escucha solo en 127.0.0.1 con un token aleatorio
 * que guarda en ~/.mesa-studio/puente.json (permiso solo para tu usuario).
 * Lo que necesita tus claves, tu sesión de Flow o tu confirmación pasa por aquí: las claves nunca salen de la app.
 */
export const ARCHIVO_PUENTE = join(DIR_CONFIG, 'puente.json')

export interface DatosPuente { puerto: number; token: string; pid: number }

export function leerPuente(): DatosPuente | null {
  if (!existsSync(ARCHIVO_PUENTE)) return null
  try {
    const d = JSON.parse(readFileSync(ARCHIVO_PUENTE, 'utf8')) as DatosPuente
    try { process.kill(d.pid, 0) } catch { return null } // la app ya no está corriendo
    return d
  } catch {
    return null
  }
}

export const APP_CERRADA = 'Mesa Studio no está abierta. Ábrela (npm run dev en la carpeta del repo) y vuelve a intentar: esta acción usa tus claves o tu sesión, que viven en la app.'

export async function llamarApp(accion: string, args: Record<string, unknown>): Promise<unknown> {
  const p = leerPuente()
  if (!p) throw new Error(APP_CERRADA)
  let res: Response
  try {
    res = await fetch(`http://127.0.0.1:${p.puerto}/accion`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-mesa-token': p.token },
      body: JSON.stringify({ accion, args }),
      signal: AbortSignal.timeout(15 * 60_000)
    })
  } catch {
    throw new Error(APP_CERRADA)
  }
  const r = (await res.json()) as { ok: boolean; valor?: unknown; error?: string }
  if (!r.ok) throw new Error(r.error ?? 'La app devolvió un error.')
  return r.valor
}
