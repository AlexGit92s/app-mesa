import { BrowserWindow, clipboard, shell, type DownloadItem } from 'electron'
import { existsSync, renameSync } from 'node:fs'
import { extname, join } from 'node:path'
import { VentanaWeb } from '../web/ventana'
import { scriptEnfocarCaja, scriptLargoCaja } from './selectores'

const espera = (ms: number) => new Promise((r) => setTimeout(r, ms))

/**
 * La web de ElevenLabs dentro de la app, para usar tu suscripción sin clave de API.
 * La sesión queda en el perfil "persist:elevenlabs" de tu computadora.
 * La app solo pega el guion; la voz, el botón de generar y la descarga los eliges tú.
 */
export class ControlEleven extends VentanaWeb {
  private carpetaReel: string | null = null

  constructor(ventana: BrowserWindow, url: () => string, private alBajar: (ruta: string, archivo: string) => void) {
    super(ventana, 'persist:elevenlabs', url)
  }

  /** La descarga se guarda como voice.mp3 del reel abierto. Si ya había una voz, se guarda una copia antes. */
  protected alDescargar(item: DownloadItem): void {
    const ruta = this.carpetaReel
    if (!ruta) return
    const ext = (extname(item.getFilename()) || '.mp3').toLowerCase()
    const destino = join(ruta, `voice${ext}`)
    if (existsSync(destino)) renameSync(destino, join(ruta, `voice-anterior-${Date.now()}${ext}`))
    item.setSavePath(destino)
    item.once('done', (_ev, estado) => {
      this.avisar('eleven:descarga', { nombre: `voice${ext}`, estado })
      if (estado === 'completed') this.alBajar(ruta, destino)
    })
  }

  destino(ruta: string | null): void {
    this.carpetaReel = ruta
  }

  /** Aproximado: hay cookies de sesión de elevenlabs.io en el perfil de la app. */
  async tieneSesion(): Promise<boolean> {
    const cookies = await this.ses.cookies.get({ domain: 'elevenlabs.io' })
    return cookies.some((c) => /session|auth|token/i.test(c.name))
  }

  /** Pega el texto en la caja como si lo escribieras, para que la página lo registre. */
  async llenar(texto: string): Promise<{ ok: boolean; motivo?: string }> {
    if (!this.vista) return { ok: false, motivo: 'Abre primero la pestaña ElevenLabs.' }
    const wc = this.vista.webContents
    if (wc.isLoading()) await espera(1500)
    const r = (await wc.executeJavaScript(scriptEnfocarCaja(), true)) as { ok: boolean; motivo?: string }
    if (!r.ok) return r
    await wc.insertText(texto)
    await espera(300)
    const largo = Number(await wc.executeJavaScript(scriptLargoCaja(), true).catch(() => 0))
    if (largo < Math.min(20, texto.length)) return { ok: false, motivo: 'La página no aceptó el texto. Usa "Copiar guion" y pégalo tú con Ctrl+V.' }
    return { ok: true }
  }

  /** Por si la página no deja pegar: copia el guion y abre ElevenLabs en tu navegador. */
  copiar(texto: string, abrirFuera = false): void {
    clipboard.writeText(texto)
    if (abrirFuera) shell.openExternal(this.url())
  }
}
