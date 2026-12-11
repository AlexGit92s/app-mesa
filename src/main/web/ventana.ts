import { BrowserWindow, WebContentsView, session, type DownloadItem, type Rectangle, type Session } from 'electron'

/** Agente de usuario de Chrome normal (sin "Electron"), para que las páginas no rechacen el navegador. */
export function agenteChrome(): string {
  const chrome = process.versions.chrome
  const so = process.platform === 'win32' ? 'Windows NT 10.0; Win64; x64'
    : process.platform === 'darwin' ? 'Macintosh; Intel Mac OS X 10_15_7' : 'X11; Linux x86_64'
  return `Mozilla/5.0 (${so}) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${chrome} Safari/537.36`
}

/**
 * Una página web dentro de la app (Flow, ElevenLabs) con su propio perfil guardado en tu computadora.
 * Tú inicias sesión en la página: ni la app ni la IA ven tu contraseña.
 */
export abstract class VentanaWeb {
  protected vista: WebContentsView | null = null
  protected readonly ses: Session

  constructor(protected ventana: BrowserWindow, private particion: string, protected url: () => string) {
    this.ses = session.fromPartition(particion)
    this.ses.setUserAgent(agenteChrome())
    this.ses.on('will-download', (_e, item) => this.alDescargar(item))
  }

  /** Cada página decide dónde guarda lo que descargas. */
  protected abstract alDescargar(item: DownloadItem): void

  abrir(bounds: Rectangle): void {
    if (!this.vista) {
      this.vista = new WebContentsView({ webPreferences: { partition: this.particion, sandbox: true, contextIsolation: true } })
      this.vista.webContents.setWindowOpenHandler(({ url }) => {
        // Las ventanas de inicio de sesión (Google, etc.) se abren en la misma vista.
        if (url.startsWith('https://')) this.vista?.webContents.loadURL(url)
        return { action: 'deny' }
      })
      this.vista.webContents.loadURL(this.url())
    }
    this.ventana.contentView.addChildView(this.vista)
    this.vista.setBounds(bounds)
  }

  mover(bounds: Rectangle): void {
    this.vista?.setBounds(bounds)
  }

  ocultar(): void {
    if (this.vista) this.ventana.contentView.removeChildView(this.vista)
  }

  inspeccionar(): void {
    this.vista?.webContents.openDevTools({ mode: 'detach' })
  }

  recargar(): void {
    this.vista?.webContents.loadURL(this.url())
  }

  protected avisar(canal: string, dato: unknown): void {
    if (!this.ventana.isDestroyed()) this.ventana.webContents.send(canal, dato)
  }
}
