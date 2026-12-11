import { createServer, type Server } from 'node:http'
import { randomBytes, timingSafeEqual } from 'node:crypto'
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { ARCHIVO_PUENTE } from '../core/puente'
import { DIR_CONFIG } from '../core/espacio'

export type AccionPuente = (args: Record<string, unknown>) => Promise<unknown> | unknown

let servidor: Server | null = null

/** Abre el puente local para que Claude Code o Codex (vía MCP) usen lo que solo la app puede hacer. */
export function iniciarPuente(acciones: Record<string, AccionPuente>): void {
  const token = randomBytes(32).toString('hex')
  const esperado = Buffer.from(token)
  servidor = createServer((req, res) => {
    const responder = (codigo: number, cuerpo: unknown) => {
      res.writeHead(codigo, { 'content-type': 'application/json' })
      res.end(JSON.stringify(cuerpo))
    }
    const dado = Buffer.from(String(req.headers['x-mesa-token'] ?? ''))
    // Sin token correcto no hay nada. Las páginas web no pueden poner este encabezado sin permiso del navegador.
    if (req.method !== 'POST' || req.url !== '/accion' || req.headers.origin || dado.length !== esperado.length || !timingSafeEqual(dado, esperado)) {
      responder(403, { ok: false, error: 'No permitido.' })
      return
    }
    let cuerpo = ''
    req.on('data', (d) => {
      cuerpo += d
      if (cuerpo.length > 2_000_000) req.destroy()
    })
    req.on('end', async () => {
      try {
        const { accion, args } = JSON.parse(cuerpo) as { accion: string; args: Record<string, unknown> }
        const fn = acciones[accion]
        if (!fn) throw new Error(`Acción desconocida: ${accion}`)
        responder(200, { ok: true, valor: await fn(args ?? {}) })
      } catch (e) {
        responder(200, { ok: false, error: e instanceof Error ? e.message : String(e) })
      }
    })
  })
  servidor.listen(0, '127.0.0.1', () => {
    const dir = servidor!.address()
    if (!dir || typeof dir === 'string') return
    mkdirSync(DIR_CONFIG, { recursive: true })
    writeFileSync(ARCHIVO_PUENTE, JSON.stringify({ puerto: dir.port, token, pid: process.pid }), { mode: 0o600 })
  })
}

export function cerrarPuente(): void {
  servidor?.close()
  rmSync(ARCHIVO_PUENTE, { force: true })
}
