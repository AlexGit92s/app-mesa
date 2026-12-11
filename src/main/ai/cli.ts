import { spawn } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { GuionReel } from '@shared/types'
import { esquemaGuion, validarGuion } from './esquema'

/**
 * Escribir con tu suscripción: la app llama a Claude Code (`claude -p`) o a Codex (`codex exec`)
 * instalados en tu compu, con la sesión que ya iniciaste en ellos. No usa clave de API.
 */
export type CLI = 'claude' | 'codex'

export interface EstadoCLI {
  instalado: boolean
  version: string
  /** true/false si se pudo saber; null si esa CLI no lo dice sin hacer una consulta. */
  sesion: boolean | null
  detalle: string
}

const esWindows = process.platform === 'win32'

/** En Windows las CLIs de npm son .cmd y necesitan shell; ahí cada argumento va entre comillas. */
export function ejecutar(
  cmd: string,
  args: string[],
  opts: { entrada?: string; cwd?: string; quitarEnv?: string[]; timeoutMs?: number } = {}
): Promise<{ codigo: number | null; salida: string; error: string }> {
  const env = { ...process.env }
  for (const k of opts.quitarEnv ?? []) delete env[k]
  const argsFinal = esWindows ? args.map((a) => `"${a.replace(/"/g, '\\"')}"`) : args
  return new Promise((resolve) => {
    let salida = ''
    let error = ''
    let hijo
    try {
      hijo = spawn(cmd, argsFinal, { cwd: opts.cwd, env, shell: esWindows, windowsHide: true })
    } catch (e) {
      resolve({ codigo: -1, salida: '', error: String(e) })
      return
    }
    const reloj = setTimeout(() => hijo.kill(), opts.timeoutMs ?? 10 * 60_000)
    hijo.stdout.on('data', (d) => (salida += d))
    hijo.stderr.on('data', (d) => (error += d))
    hijo.on('error', (e) => { clearTimeout(reloj); resolve({ codigo: -1, salida, error: error + String(e) }) })
    hijo.on('close', (codigo) => { clearTimeout(reloj); resolve({ codigo, salida, error }) })
    if (opts.entrada !== undefined) hijo.stdin.end(opts.entrada)
    else hijo.stdin.end()
  })
}

export async function detectarCLIs(): Promise<Record<CLI, EstadoCLI>> {
  const [c, x] = await Promise.all([
    ejecutar('claude', ['--version'], { timeoutMs: 15_000 }),
    ejecutar('codex', ['--version'], { timeoutMs: 15_000 })
  ])
  const claude: EstadoCLI = {
    instalado: c.codigo === 0,
    version: c.salida.trim(),
    sesion: null,
    detalle: c.codigo === 0 ? 'Instalado. Usa el botón Probar para confirmar que la sesión funciona.' : 'No encontré el comando claude.'
  }
  const codex: EstadoCLI = { instalado: x.codigo === 0, version: x.salida.trim(), sesion: null, detalle: x.codigo === 0 ? '' : 'No encontré el comando codex.' }
  if (codex.instalado) {
    const s = await ejecutar('codex', ['login', 'status'], { timeoutMs: 15_000, quitarEnv: ['OPENAI_API_KEY'] })
    codex.sesion = s.codigo === 0
    codex.detalle = (s.salida || s.error).trim().split('\n')[0] || (codex.sesion ? 'Sesión iniciada.' : 'Sin sesión.')
  }
  return { claude, codex }
}

function carpetaTemporal(): string {
  return mkdtempSync(join(tmpdir(), 'mesa-ia-'))
}

function explicarFallo(cli: CLI, r: { codigo: number | null; error: string; salida: string }): Error {
  const texto = (r.error || r.salida).trim().slice(-600)
  if (r.codigo === -1) {
    return new Error(cli === 'claude'
      ? 'No encontré Claude Code en esta compu. Instálalo y abre `claude` una vez para iniciar sesión (ve a Accesos).'
      : 'No encontré Codex en esta compu. Instálalo y corre `codex login` (ve a Accesos).')
  }
  if (/login|log in|auth|unauthori|sign in|credential/i.test(texto)) {
    return new Error(cli === 'claude'
      ? 'Claude Code no tiene sesión. Abre una terminal, corre `claude` y entra con tu cuenta Pro o Max.'
      : 'Codex no tiene sesión. Corre `codex login` y entra con tu cuenta de ChatGPT.')
  }
  return new Error(`${cli === 'claude' ? 'Claude Code' : 'Codex'} falló: ${texto || `código ${r.codigo}`}`)
}

/** Texto libre con tu suscripción. */
export async function preguntarConCLI(cli: CLI, prompt: string, timeoutMs = 10 * 60_000): Promise<string> {
  const dir = carpetaTemporal()
  try {
    if (cli === 'claude') {
      // Sin ANTHROPIC_API_KEY en el entorno, Claude Code usa tu suscripción y no cobra por API.
      const r = await ejecutar('claude', ['-p', '--output-format', 'json'], { entrada: prompt, cwd: dir, quitarEnv: ['ANTHROPIC_API_KEY'], timeoutMs })
      if (r.codigo !== 0) throw explicarFallo('claude', r)
      let datos: { result?: string; is_error?: boolean }
      try { datos = JSON.parse(r.salida) } catch { return r.salida.trim() }
      if (datos.is_error) throw explicarFallo('claude', { ...r, error: datos.result ?? '' })
      return (datos.result ?? '').trim()
    }
    const salida = join(dir, 'respuesta.txt')
    const r = await ejecutar('codex', ['exec', '--skip-git-repo-check', '--sandbox', 'read-only', '-o', salida, '-'], {
      entrada: prompt, cwd: dir, quitarEnv: ['OPENAI_API_KEY'], timeoutMs
    })
    if (r.codigo !== 0) throw explicarFallo('codex', r)
    return readFileSync(salida, 'utf8').trim()
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

/** Guion completo con tu suscripción. La respuesta se valida igual que por API. */
export async function escribirConCLI(cli: CLI, sistema: string, pedido: string): Promise<GuionReel> {
  const esquema = esquemaGuion()
  const prompt = [
    sistema,
    '---',
    pedido,
    '---',
    'Responde SOLO con un objeto JSON que cumpla este esquema. Sin texto antes ni después, sin usar herramientas.',
    JSON.stringify(esquema)
  ].join('\n\n')

  if (cli === 'codex') {
    // Codex puede forzar el formato con --output-schema.
    const dir = carpetaTemporal()
    try {
      const archivoEsquema = join(dir, 'esquema.json')
      const salida = join(dir, 'respuesta.json')
      writeFileSync(archivoEsquema, JSON.stringify(esquema))
      const r = await ejecutar('codex', ['exec', '--skip-git-repo-check', '--sandbox', 'read-only', '--output-schema', archivoEsquema, '-o', salida, '-'], {
        entrada: prompt, cwd: dir, quitarEnv: ['OPENAI_API_KEY']
      })
      if (r.codigo !== 0) throw explicarFallo('codex', r)
      return validarGuion(readFileSync(salida, 'utf8'))
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  }
  return validarGuion(await preguntarConCLI('claude', prompt))
}

/** Prueba corta para el botón "Probar" de Accesos. */
export async function probarCLI(cli: CLI): Promise<string> {
  const r = await preguntarConCLI(cli, 'Responde solo con la palabra: listo', 120_000)
  return r.slice(0, 200)
}
