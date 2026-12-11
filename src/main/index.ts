import { app, BrowserWindow, dialog, ipcMain, shell } from 'electron'
import { existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { textoParaVoz } from '@shared/guion'
import { promptAyudaAccesos } from '@shared/prompts'
import { revisarReel } from '@shared/reglas'
import type { Ajustes, GuionReel, Mesa, ProveedorIA, Reel } from '@shared/types'
import { estadoAccesos } from './accesos'
import { ajustarGuion, escribirGuion, preguntar } from './ai'
import { ajustesParaVentana, guardarAjustes, leerAjustes } from './ajustes'
import {
  exportarParaConsola, guardarMesas, guardarReel, importarKitDesdeRemotion, leerMesas, leerReel, leerReglas, listarReels, nuevoReel
} from './espacio'
import { ControlFlow } from './flow/flow'
import { confirmarPublicacion, prepararPublicacion, type Red } from './social/publicar'
import { conectarYouTube } from './social/youtube'
import { generarVoz, tiemposDesdeAudio } from './voice/elevenlabs'

const aqui = dirname(fileURLToPath(import.meta.url))
let ventana: BrowserWindow
let flow: ControlFlow

function mesaPorId(id: string): Mesa {
  const m = leerMesas(leerAjustes().carpetaTrabajo).find((x) => x.id === id)
  if (!m) throw new Error('No encuentro esa mesa.')
  return m
}

/** Toda llamada de la ventana pasa por aquí: los errores vuelven como mensaje, no como excepción. */
function manejar<A extends unknown[], R>(canal: string, fn: (...a: A) => Promise<R> | R): void {
  ipcMain.handle(canal, async (_e, ...args) => {
    try {
      return { ok: true, valor: await fn(...(args as A)) }
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : String(err) }
    }
  })
}

function crearVentana(): void {
  ventana = new BrowserWindow({
    width: 1440,
    height: 920,
    title: 'Mesa Studio',
    webPreferences: { preload: join(aqui, '../preload/index.cjs'), sandbox: true, contextIsolation: true }
  })
  flow = new ControlFlow(ventana, () => leerAjustes().flowUrl)
  ventana.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://')) shell.openExternal(url)
    return { action: 'deny' }
  })
  if (process.env.ELECTRON_RENDERER_URL) ventana.loadURL(process.env.ELECTRON_RENDERER_URL)
  else ventana.loadFile(join(aqui, '../renderer/index.html'))
}

function registrar(): void {
  // Ajustes y accesos
  manejar('ajustes:leer', () => ajustesParaVentana())
  manejar('ajustes:guardar', (cambios: Partial<Ajustes>) => { guardarAjustes(cambios); return ajustesParaVentana() })
  manejar('accesos:estado', async () => estadoAccesos(leerAjustes(), await flow.tieneSesion()))
  manejar('accesos:preguntar', async (pregunta: string) => {
    const a = leerAjustes()
    const faltan = estadoAccesos(a, await flow.tieneSesion()).filter((x) => !x.listo && !x.opcional)
    return preguntar(a, a.proveedor, promptAyudaAccesos(faltan, pregunta))
  })
  manejar('carpeta:elegir', async () => {
    const r = await dialog.showOpenDialog(ventana, { properties: ['openDirectory', 'createDirectory'] })
    return r.canceled ? null : r.filePaths[0]
  })
  manejar('archivo:elegir', async (filtro: string) => {
    const r = await dialog.showOpenDialog(ventana, { properties: ['openFile'], filters: [{ name: filtro, extensions: filtro === 'video' ? ['mp4', 'mov'] : ['mp3', 'wav', 'm4a'] }] })
    return r.canceled ? null : r.filePaths[0]
  })
  manejar('carpeta:abrir', (ruta: string) => shell.openPath(ruta))

  // Mesas
  manejar('mesas:leer', () => leerMesas(leerAjustes().carpetaTrabajo))
  manejar('mesas:guardar', (mesas: Mesa[]) => { guardarMesas(leerAjustes().carpetaTrabajo, mesas); return leerMesas(leerAjustes().carpetaTrabajo) })
  manejar('mesas:importarKit', async () => {
    const r = await dialog.showOpenDialog(ventana, { title: 'Carpeta del proyecto Remotion', properties: ['openDirectory'] })
    return r.canceled ? null : importarKitDesdeRemotion(r.filePaths[0])
  })

  // Reels
  manejar('reels:listar', (mesaId: string) => listarReels(leerAjustes().carpetaTrabajo, mesaPorId(mesaId)))
  manejar('reels:escribir', async (mesaId: string, idea: string, proveedor: ProveedorIA) => {
    const a = leerAjustes()
    const mesa = mesaPorId(mesaId)
    const guion = await escribirGuion(a, proveedor, mesa, idea)
    const { reel, ruta } = nuevoReel(a.carpetaTrabajo, mesa, idea, proveedor)
    reel.guion = guion
    guardarReel(ruta, reel)
    exportarParaConsola(ruta, reel, mesa)
    return { ruta, reel }
  })
  manejar('reels:ajustar', async (ruta: string, instruccion: string, proveedor: ProveedorIA) => {
    const reel = leerReel(ruta)
    if (!reel.guion) throw new Error('Este reel no tiene guion.')
    const mesa = mesaPorId(reel.mesaId)
    reel.guion = await ajustarGuion(leerAjustes(), proveedor, mesa, reel.guion, instruccion)
    guardarReel(ruta, reel)
    exportarParaConsola(ruta, reel, mesa)
    return reel
  })
  manejar('reels:guardar', (ruta: string, cambios: Partial<Reel> & { guion?: GuionReel }) => {
    const reel = { ...leerReel(ruta), ...cambios }
    guardarReel(ruta, reel)
    if (reel.guion) exportarParaConsola(ruta, reel, mesaPorId(reel.mesaId))
    return leerReel(ruta)
  })
  manejar('reels:exportar', (ruta: string) => {
    const reel = leerReel(ruta)
    return exportarParaConsola(ruta, reel, mesaPorId(reel.mesaId))
  })
  manejar('reels:revisar', (ruta: string) => {
    const reel = leerReel(ruta)
    return revisarReel(reel, mesaPorId(reel.mesaId), leerReglas(leerAjustes().carpetaTrabajo))
  })

  // Voz
  manejar('voz:generar', async (ruta: string) => {
    const a = leerAjustes()
    const reel = leerReel(ruta)
    if (!reel.guion) throw new Error('Este reel no tiene guion.')
    const mesa = mesaPorId(reel.mesaId)
    const vozId = mesa.vozId || a.elevenlabsVozId
    if (!a.elevenlabsApiKey || !vozId) throw new Error('Falta la clave o el Voice ID de ElevenLabs. Ve a Accesos.')
    const r = await generarVoz({ apiKey: a.elevenlabsApiKey, vozId, modelo: a.elevenlabsModelo, texto: textoParaVoz(reel.guion.guion), carpeta: ruta })
    reel.vozSegundos = Math.round(r.segundos * 10) / 10
    reel.recursos = [...reel.recursos.filter((x) => x.tipo !== 'voz'), { archivo: 'voice.mp3', tipo: 'voz', origen: 'generado-ia', licencia: 'ElevenLabs (según tu plan)', atribucion: '' }]
    guardarReel(ruta, reel)
    exportarParaConsola(ruta, reel, mesa)
    return { segundos: reel.vozSegundos, palabras: r.palabras.length }
  })
  manejar('voz:tiempos', async (ruta: string, archivo: string) => {
    const a = leerAjustes()
    if (!a.elevenlabsApiKey) throw new Error('Falta la clave de ElevenLabs.')
    const reel = leerReel(ruta)
    const mesa = mesaPorId(reel.mesaId)
    const r = await tiemposDesdeAudio({ apiKey: a.elevenlabsApiKey, archivo, carpeta: ruta, idioma: mesa.idioma })
    reel.vozSegundos = Math.round(r.segundos * 10) / 10
    guardarReel(ruta, reel)
    exportarParaConsola(ruta, reel, mesa)
    return { segundos: reel.vozSegundos, palabras: r.palabras.length }
  })

  // Flow
  manejar('flow:abrir', (b: Electron.Rectangle) => flow.abrir(b))
  manejar('flow:mover', (b: Electron.Rectangle) => flow.mover(b))
  manejar('flow:ocultar', () => flow.ocultar())
  manejar('flow:recargar', () => flow.recargar())
  manejar('flow:inspeccionar', () => flow.inspeccionar())
  manejar('flow:sesion', () => flow.tieneSesion())
  manejar('flow:destino', (ruta: string | null, numero?: number) => {
    flow.destinoDescargas(ruta ? join(ruta, 'images') : null, numero ? `${String(numero).padStart(2, '0')}-` : '')
  })
  manejar('flow:llenar', (texto: string) => flow.llenar(texto))
  manejar('flow:copiar', (texto: string) => flow.copiarYAbrirFuera(texto))
  manejar('flow:parar', () => flow.parar())
  manejar('flow:lote', async (ruta: string) => {
    const a = leerAjustes()
    if (!a.flowModoAutomatico) throw new Error('El modo automático está apagado. Actívalo en Accesos > Flow si aceptas el riesgo.')
    const reel = leerReel(ruta)
    if (!reel.guion) throw new Error('Este reel no tiene guion.')
    flow.destinoDescargas(join(ruta, 'images'))
    await flow.lote(
      reel.guion.escenas.map((e) => ({ numero: e.numero, prompt: e.promptImagen })),
      a.flowPausaMinSeg, a.flowPausaMaxSeg,
      (msg) => ventana.webContents.send('flow:aviso', msg)
    )
  })

  // Redes: siempre en dos pasos (preparar + confirmar)
  manejar('redes:preparar', (red: Red, ruta: string, video: string) => {
    const reel = leerReel(ruta)
    return prepararPublicacion(red, video, reel, mesaPorId(reel.mesaId), leerReglas(leerAjustes().carpetaTrabajo))
  })
  manejar('redes:confirmar', (token: string, ruta: string) => confirmarPublicacion(token, leerAjustes(), leerReel(ruta)))
  manejar('redes:conectarYouTube', async () => {
    const a = leerAjustes()
    if (!a.youtubeClientId || !a.youtubeClientSecret) throw new Error('Primero guarda el Client ID y el Client Secret de Google.')
    const refresh = await conectarYouTube(a.youtubeClientId, a.youtubeClientSecret)
    guardarAjustes({ youtubeRefreshToken: refresh })
    return true
  })
  manejar('video:buscar', (ruta: string) => {
    for (const f of ['out/reel.mp4', 'out/video.mp4', 'reel.mp4']) if (existsSync(join(ruta, f))) return join(ruta, f)
    return null
  })
}

app.whenReady().then(() => {
  registrar()
  crearVentana()
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) crearVentana() })
})

app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit() })
