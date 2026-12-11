import { BrowserWindow, clipboard, shell, type DownloadItem } from 'electron'
import { join } from 'node:path'
import { VentanaWeb } from '../web/ventana'
import { scriptGenerar, scriptLlenar, scriptSigueGenerando } from './selectores'

const espera = (ms: number) => new Promise((r) => setTimeout(r, ms))
const azar = (min: number, max: number) => Math.round((min + Math.random() * Math.max(0, max - min)) * 1000)

/**
 * Navegador de Flow dentro de la app. La sesión de Google queda en el perfil "persist:flow"
 * de tu computadora. Ni la app ni la IA ven tu contraseña: tú inicias sesión en la página.
 */
export class ControlFlow extends VentanaWeb {
  private carpetaDescargas: string | null = null
  private prefijo = ''
  private detener = false

  constructor(ventana: BrowserWindow, url: () => string) {
    super(ventana, 'persist:flow', url)
  }

  protected alDescargar(item: DownloadItem): void {
    if (!this.carpetaDescargas) return
    const nombre = `${this.prefijo}${item.getFilename()}`
    item.setSavePath(join(this.carpetaDescargas, nombre))
    item.once('done', (_ev, estado) => this.avisar('flow:descarga', { nombre, estado }))
  }

  /** Las descargas que hagas en Flow van a la carpeta images/ del reel, con el número de escena delante. */
  destinoDescargas(carpeta: string | null, prefijo = ''): void {
    this.carpetaDescargas = carpeta
    this.prefijo = prefijo
  }

  async tieneSesion(): Promise<boolean> {
    const cookies = await this.ses.cookies.get({ domain: '.google.com' })
    return cookies.some((c) => c.name === 'SID' || c.name === '__Secure-3PSID')
  }

  async llenar(texto: string): Promise<{ ok: boolean; motivo?: string }> {
    if (!this.vista) return { ok: false, motivo: 'Abre primero la pestaña Flow.' }
    return this.vista.webContents.executeJavaScript(scriptLlenar(texto), true)
  }

  async generar(): Promise<{ ok: boolean; motivo?: string }> {
    if (!this.vista) return { ok: false, motivo: 'Abre primero la pestaña Flow.' }
    return this.vista.webContents.executeJavaScript(scriptGenerar(), true)
  }

  /** Modo portapapeles: para cuando Google no deja iniciar sesión dentro de la app. */
  copiarYAbrirFuera(texto: string): void {
    clipboard.writeText(texto)
    shell.openExternal(this.url())
  }

  parar(): void {
    this.detener = true
  }

  /**
   * Modo automático (apagado por defecto): llena y genera escena por escena, con pausas al azar.
   * Tú ves todo en pantalla y puedes pararlo. Google puede detectar uso automatizado: úsalo con cuidado.
   */
  async lote(escenas: { numero: number; prompt: string }[], pausaMin: number, pausaMax: number, aviso: (msg: string) => void): Promise<void> {
    this.detener = false
    for (const e of escenas) {
      if (this.detener) { aviso('Detenido.'); return }
      this.prefijo = `${String(e.numero).padStart(2, '0')}-`
      aviso(`Escena ${e.numero}: escribiendo el prompt`)
      const r1 = await this.llenar(e.prompt)
      if (!r1.ok) { aviso(r1.motivo ?? 'No pude escribir el prompt.'); return }
      await espera(azar(1.5, 3.5))
      const r2 = await this.generar()
      if (!r2.ok) { aviso(r2.motivo ?? 'No pude pulsar generar.'); return }
      aviso(`Escena ${e.numero}: generando`)
      await espera(azar(8, 12))
      for (let i = 0; i < 60 && !this.detener; i++) {
        const sigue = await this.vista!.webContents.executeJavaScript(scriptSigueGenerando(), true).catch(() => false)
        if (!sigue) break
        await espera(5000)
      }
      const pausa = azar(pausaMin, pausaMax)
      aviso(`Escena ${e.numero}: lista. Pausa de ${Math.round(pausa / 1000)} s`)
      await espera(pausa)
    }
    aviso('Lote terminado. Descarga las imágenes que te gusten: se guardan en images/ del reel.')
  }
}
