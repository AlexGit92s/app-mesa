import { contextBridge, ipcRenderer } from 'electron'

const canales = [
  'ajustes:leer', 'ajustes:guardar', 'accesos:estado', 'accesos:preguntar', 'carpeta:elegir', 'archivo:elegir', 'carpeta:abrir',
  'mesas:leer', 'mesas:guardar', 'mesas:importarKit',
  'reels:listar', 'reels:escribir', 'reels:ajustar', 'reels:guardar', 'reels:exportar', 'reels:revisar',
  'voz:generar', 'voz:tiempos',
  'flow:abrir', 'flow:mover', 'flow:ocultar', 'flow:recargar', 'flow:inspeccionar', 'flow:sesion', 'flow:destino', 'flow:llenar', 'flow:copiar', 'flow:parar', 'flow:lote',
  'redes:preparar', 'redes:confirmar', 'redes:conectarYouTube', 'video:buscar'
] as const

contextBridge.exposeInMainWorld('mesa', {
  llamar: (canal: (typeof canales)[number], ...args: unknown[]) => {
    if (!canales.includes(canal)) throw new Error(`Canal no permitido: ${canal}`)
    return ipcRenderer.invoke(canal, ...args)
  },
  escuchar: (canal: 'flow:aviso' | 'flow:descarga', fn: (dato: unknown) => void) => {
    const h = (_e: unknown, dato: unknown) => fn(dato)
    ipcRenderer.on(canal, h)
    return () => ipcRenderer.removeListener(canal, h)
  }
})
