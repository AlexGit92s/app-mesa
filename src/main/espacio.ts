import { app } from 'electron'
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, extname, join } from 'node:path'
import { construirFlowMd, construirScriptMd, slug, type Palabra } from '@shared/guion'
import type { ConfigReglas } from '@shared/reglas'
import { construirTimeline } from '@shared/timeline'
import { Mesa, Reel, type ComponenteKit } from '@shared/types'

/** Carpeta de recursos de la app (skills, reglas): en desarrollo es la raíz del repo; empaquetada, resources/. */
export function recursos(...p: string[]): string {
  const base = app.isPackaged ? process.resourcesPath : app.getAppPath()
  return join(base, ...p)
}

const archivoMesas = (carpeta: string) => join(carpeta, 'mesas.json')

export function leerMesas(carpeta: string): Mesa[] {
  const f = archivoMesas(carpeta)
  if (!existsSync(f)) {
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

export function nuevoReel(carpeta: string, mesa: Mesa, idea: string, proveedor: Reel['proveedor']): { reel: Reel; ruta: string } {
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
  const destinoSkill = join(ruta, '.claude', 'skills', 'motor')
  mkdirSync(destinoSkill, { recursive: true })
  cpSync(recursos('skills', 'motor'), destinoSkill, { recursive: true })
  const guia = `# Reel ${reel.id}\n\nUsa la skill **motor** (.claude/skills/motor/SKILL.md) para armar este reel en Remotion.\nLee primero script.md y timeline.json. Los tiempos reales de la voz están en words.json.\n`
  writeFileSync(join(ruta, 'CLAUDE.md'), guia)
  writeFileSync(join(ruta, 'AGENTS.md'), guia.replace('(.claude/skills/motor/SKILL.md)', '(.claude/skills/motor/SKILL.md, léelo como instrucciones)'))
  return ['script.md', 'flow-prompts.md', 'timeline.json', 'kit.json', '.claude/skills/motor/SKILL.md', 'CLAUDE.md', 'AGENTS.md']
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
