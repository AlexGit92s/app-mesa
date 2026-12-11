import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { basename, dirname, extname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { construirFlowMd, construirScriptMd, slug, type Palabra } from '@shared/guion'
import type { ConfigReglas } from '@shared/reglas'
import { construirTimeline } from '@shared/timeline'
import { Mesa, Reel, type ComponenteKit } from '@shared/types'

/**
 * Este módulo no usa Electron: lo comparten la app, el servidor MCP y la línea de comandos.
 * El código compilado vive en out/main/, así que la raíz del repo está dos carpetas arriba.
 */
const aqui = dirname(fileURLToPath(import.meta.url))
let baseRecursos = [resolve(aqui, '..', '..'), resolve(aqui, '..', '..', '..')].find((d) => existsSync(join(d, 'skills'))) ?? resolve(aqui, '..', '..')

/** La app empaquetada indica dónde quedaron skills/, rules/ y examples/. */
export function fijarRecursos(dir: string): void {
  if (existsSync(join(dir, 'skills'))) baseRecursos = dir
}

/** Carpeta de recursos de la app (skills, reglas, ejemplos). */
export function recursos(...p: string[]): string {
  return join(baseRecursos, ...p)
}

/** Cómo arrancar el servidor MCP de Mesa Studio desde Claude Code o Codex. */
export interface ComandoMcp { command: string; args: string[]; env: Record<string, string> }

export function comandoMcp(): ComandoMcp {
  const script = join(aqui, 'mcp.js')
  // Dentro de Electron, el mismo ejecutable corre como Node con ELECTRON_RUN_AS_NODE.
  return process.versions.electron
    ? { command: process.execPath, args: [script], env: { ELECTRON_RUN_AS_NODE: '1' } }
    : { command: process.execPath, args: [script], env: {} }
}

/** Archivo que dice a las herramientas externas dónde está la carpeta de trabajo y cómo hablar con la app abierta. */
export const DIR_CONFIG = join(homedir(), '.mesa-studio')

export function carpetaPorDefecto(): string {
  try {
    const c = JSON.parse(readFileSync(join(DIR_CONFIG, 'config.json'), 'utf8')) as { carpeta?: string }
    if (c.carpeta) return c.carpeta
  } catch { /* sin config todavía */ }
  return process.env.MESA_CARPETA || join(homedir(), 'MesaStudio')
}

export function anotarCarpeta(carpeta: string): void {
  mkdirSync(DIR_CONFIG, { recursive: true })
  writeFileSync(join(DIR_CONFIG, 'config.json'), JSON.stringify({ carpeta }, null, 2), { mode: 0o600 })
}

/** Una ruta de reel tiene que estar dentro de la carpeta de trabajo y tener reel.json. */
export function rutaDeReel(carpeta: string, ruta: string): string {
  const r = resolve(ruta)
  const rel = relative(resolve(carpeta), r)
  if (rel.startsWith('..') || rel === '' || resolve(carpeta, rel) !== r) throw new Error(`Esa carpeta no está dentro de la carpeta de trabajo (${carpeta}).`)
  if (!existsSync(join(r, 'reel.json'))) throw new Error('Esa carpeta no es un reel (no tiene reel.json).')
  return r
}

const archivoMesas = (carpeta: string) => join(carpeta, 'mesas.json')

export function leerMesas(carpeta: string): Mesa[] {
  const f = archivoMesas(carpeta)
  if (!existsSync(f)) {
    mkdirSync(carpeta, { recursive: true })
    const ejemplo = JSON.parse(readFileSync(recursos('examples', 'mesa-ejemplo.json'), 'utf8'))
    writeFileSync(f, JSON.stringify([ejemplo], null, 2))
  }
  return (JSON.parse(readFileSync(f, 'utf8')) as unknown[]).map((m) => Mesa.parse(m))
}

export function guardarMesas(carpeta: string, mesas: Mesa[]): void {
  writeFileSync(archivoMesas(carpeta), JSON.stringify(mesas.map((m) => Mesa.parse(m)), null, 2))
}

export function leerReglas(carpeta: string): ConfigReglas {
  const propia = join(carpeta, 'reglas.json')
  return JSON.parse(readFileSync(existsSync(propia) ? propia : recursos('rules', 'reglas.json'), 'utf8'))
}

export function carpetaReel(carpeta: string, mesa: Mesa, reelId: string): string {
  return join(carpeta, slug(mesa.nombre), reelId)
}

export function nuevoReel(carpeta: string, mesa: Mesa, idea: string, proveedor: string): { reel: Reel; ruta: string } {
  const fecha = new Date().toISOString().slice(0, 10)
  const id = `${fecha}-${slug(idea, 30)}-${Math.random().toString(36).slice(2, 6)}`
  const reel: Reel = Reel.parse({ version: 1, id, mesaId: mesa.id, creado: new Date().toISOString(), proveedor, idea, guion: null })
  const ruta = carpetaReel(carpeta, mesa, id)
  mkdirSync(join(ruta, 'images'), { recursive: true })
  guardarReel(ruta, reel)
  return { reel, ruta }
}

export function guardarReel(ruta: string, reel: Reel): void {
  writeFileSync(join(ruta, 'reel.json'), JSON.stringify(Reel.parse(reel), null, 2))
}

export function leerReel(ruta: string): Reel {
  return Reel.parse(JSON.parse(readFileSync(join(ruta, 'reel.json'), 'utf8')))
}

export function listarReels(carpeta: string, mesa: Mesa): { ruta: string; reel: Reel }[] {
  const dir = join(carpeta, slug(mesa.nombre))
  if (!existsSync(dir)) return []
  return readdirSync(dir, { withFileTypes: true })
    .filter((d) => d.isDirectory() && existsSync(join(dir, d.name, 'reel.json')))
    .map((d) => ({ ruta: join(dir, d.name), reel: leerReel(join(dir, d.name)) }))
    .sort((a, b) => b.reel.creado.localeCompare(a.reel.creado))
}

export function leerPalabras(ruta: string): Palabra[] | undefined {
  const f = join(ruta, 'words.json')
  return existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : undefined
}

/**
 * Escribe todo lo que la consola necesita en la carpeta del reel:
 * script.md, flow-prompts.md, timeline.json, kit.json, la skill motor y un CLAUDE.md/AGENTS.md que la apunta.
 */
export function exportarParaConsola(ruta: string, reel: Reel, mesa: Mesa): string[] {
  if (!reel.guion) throw new Error('El reel no tiene guion todavía.')
  const palabras = leerPalabras(ruta)
  const timeline = construirTimeline(reel.guion, mesa, palabras, reel.vozSegundos ?? undefined)
  writeFileSync(join(ruta, 'script.md'), construirScriptMd(reel.guion, mesa))
  writeFileSync(join(ruta, 'flow-prompts.md'), construirFlowMd(reel.guion))
  writeFileSync(join(ruta, 'timeline.json'), JSON.stringify(timeline, null, 2))
  writeFileSync(join(ruta, 'kit.json'), JSON.stringify(mesa.kit, null, 2))
  for (const skill of ['motor', 'mesa-studio']) {
    const destino = join(ruta, '.claude', 'skills', skill)
    mkdirSync(destino, { recursive: true })
    cpSync(recursos('skills', skill), destino, { recursive: true })
  }
  // Claude Code (y Codex, si lo configuras) encuentra aquí las herramientas de la app.
  writeFileSync(join(ruta, '.mcp.json'), JSON.stringify({ mcpServers: { 'mesa-studio': comandoMcp() } }, null, 2))
  const guia = [
    `# Reel ${reel.id}`,
    '',
    `Carpeta de este reel: ${ruta}`,
    '',
    '- Para armar el video en Remotion usa la skill **motor** (.claude/skills/motor/SKILL.md).',
    '- Para todo lo demás (guion, voz, Flow, reglas, subida) usa las herramientas MCP `mesa-studio` y la skill **mesa-studio** (.claude/skills/mesa-studio/SKILL.md).',
    '- Lee primero script.md y timeline.json. Los tiempos reales de la voz están en words.json.',
    '- Nunca pidas claves por chat. Subir a redes siempre lo confirma el usuario en la app.',
    ''
  ].join('\n')
  writeFileSync(join(ruta, 'CLAUDE.md'), guia)
  writeFileSync(join(ruta, 'AGENTS.md'), guia.replace(/\(\.claude\/skills\/([a-z-]+)\/SKILL\.md\)/g, '(.claude/skills/$1/SKILL.md, léelo como instrucciones)'))
  return ['script.md', 'flow-prompts.md', 'timeline.json', 'kit.json', '.claude/skills/motor/SKILL.md', '.claude/skills/mesa-studio/SKILL.md', '.mcp.json', 'CLAUDE.md', 'AGENTS.md']
}

/** Lee los nombres de componentes de un proyecto Remotion (archivos .tsx) para actualizar el kit. */
export function importarKitDesdeRemotion(carpetaRemotion: string): ComponenteKit[] {
  const encontrados = new Map<string, ComponenteKit>()
  const recorrer = (dir: string, nivel: number): void => {
    if (nivel > 4 || !existsSync(dir)) return
    for (const d of readdirSync(dir, { withFileTypes: true })) {
      if (d.name === 'node_modules' || d.name.startsWith('.')) continue
      const p = join(dir, d.name)
      if (d.isDirectory()) recorrer(p, nivel + 1)
      else if (extname(d.name) === '.tsx') {
        const texto = readFileSync(p, 'utf8')
        for (const m of texto.matchAll(/export\s+(?:const|function)\s+([A-Z][A-Za-z0-9]+)/g)) {
          if (!encontrados.has(m[1])) encontrados.set(m[1], { nombre: m[1], descripcion: `de ${basename(p)}`, campos: [] })
        }
      }
    }
  }
  recorrer(join(carpetaRemotion, 'src'), 0)
  return [...encontrados.values()]
}
