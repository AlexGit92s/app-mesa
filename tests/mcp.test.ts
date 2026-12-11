import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { guion } from './fixture'

// Prueba de punta a punta del servidor MCP compilado (npm run build primero). Se salta si no está compilado.
const servidor = resolve('out/main/mcp.js')
const hay = existsSync(servidor)

describe.skipIf(!hay)('servidor MCP', () => {
  const base = mkdtempSync(join(tmpdir(), 'mesa-mcp-'))
  const cliente = new Client({ name: 'prueba', version: '1.0.0' })
  const texto = (r: unknown) => ((r as { content: { text: string }[] }).content[0].text)
  const json = (r: unknown) => JSON.parse(texto(r))

  beforeAll(async () => {
    await cliente.connect(new StdioClientTransport({
      command: process.execPath,
      args: [servidor],
      env: { ...process.env, HOME: base, USERPROFILE: base, MESA_CARPETA: join(base, 'trabajo') } as Record<string, string>
    }))
  })
  afterAll(async () => { await cliente.close(); rmSync(base, { recursive: true, force: true }) })

  it('expone las herramientas y ninguna publica', async () => {
    const { tools } = await cliente.listTools()
    const nombres = tools.map((t) => t.name)
    expect(nombres).toEqual(expect.arrayContaining(['crear_reel', 'guardar_guion', 'generar_voz', 'flow_llenar_escena', 'revisar_reglas', 'preparar_subida', 'proponer_ideas', 'elevenlabs_web_llenar', 'vista_previa']))
    expect(nombres.some((n) => /publicar|confirmar|etiqueta/.test(n))).toBe(false)
  })

  it('crea un reel, guarda el guion, revisa y exporta', async () => {
    const mesas = json(await cliente.callTool({ name: 'listar_mesas', arguments: {} }))
    const { ruta } = json(await cliente.callTool({ name: 'crear_reel', arguments: { mesaId: mesas[0].id, idea: 'Una carta que llegó tarde' } }))
    const g = await cliente.callTool({ name: 'guardar_guion', arguments: { ruta, guion } })
    expect(g.isError).toBeFalsy()
    expect(existsSync(join(ruta, 'script.md'))).toBe(true)
    const mcp = JSON.parse(readFileSync(join(ruta, '.mcp.json'), 'utf8'))
    expect(mcp.mcpServers['mesa-studio'].args[0]).toContain('mcp.js')
    expect(existsSync(join(ruta, '.claude/skills/mesa-studio/SKILL.md'))).toBe(true)
    const reglas = json(await cliente.callTool({ name: 'revisar_reglas', arguments: { ruta } }))
    expect(reglas.find((r: { id: string }) => r.id === 'etiqueta-ia').nivel).toBe('error')
  })

  it('lo que necesita la app avisa que está cerrada', async () => {
    const mesas = json(await cliente.callTool({ name: 'listar_mesas', arguments: {} }))
    const reels = json(await cliente.callTool({ name: 'listar_reels', arguments: { mesaId: mesas[0].id } }))
    const r = await cliente.callTool({ name: 'generar_voz', arguments: { ruta: reels[0].ruta } })
    expect(r.isError).toBe(true)
    expect(texto(r)).toContain('no está abierta')
  })

  it('la vista previa dice qué falta aunque la app esté cerrada', async () => {
    const mesas = json(await cliente.callTool({ name: 'listar_mesas', arguments: {} }))
    const reels = json(await cliente.callTool({ name: 'listar_reels', arguments: { mesaId: mesas[0].id } }))
    const v = json(await cliente.callTool({ name: 'vista_previa', arguments: { ruta: reels[0].ruta } }))
    expect(v.escenasSinImagen).toEqual([1, 2, 3])
    expect(v.voz).toBe(false)
    expect(v.enPantalla).toBe(false)
  })

  it('no deja tocar carpetas fuera de la carpeta de trabajo', async () => {
    const r = await cliente.callTool({ name: 'leer_reel', arguments: { ruta: tmpdir() } })
    expect(r.isError).toBe(true)
  })
})
