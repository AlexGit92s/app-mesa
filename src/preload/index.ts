import { contextBridge, ipcRenderer } from 'electron'

const canales = [
  'ajustes:leer', 'ajustes:guardar', 'accesos:estado', 'accesos:preguntar', 'accesos:probarCLI', 'mcp:comando', 'carpeta:elegir', 'archivo:elegir', 'carpeta:abrir',
  'mesas:leer', 'mesas:guardar', 'mesas:importarKit',
  'reels:listar', 'reels:abrir', 'reels:escribir', 'reels:ajustar', 'reels:guardar', 'reels:exportar', 'reels:revisar',
  'voz:generar', 'voz:tiempos', 'accesos:whisper',
  'eleven:abrir', 'eleven:mover', 'eleven:ocultar', 'eleven:recargar', 'eleven:inspeccionar', 'eleven:sesion', 'eleven:destino', 'eleven:llenar', 'eleven:copiar',
  'ideas:proponer', 'reels:archivos', 'vista:datos', 'vista:llevarRemotion', 'vista:abrirStudio',
  'flow:abrir', 'flow:mover', 'flow:ocultar', 'flow:recargar', 'flow:inspeccionar', 'flow:sesion', 'flow:destino', 'flow:llenar', 'flow:copiar', 'flow:parar', 'flow:lote',
  'redes:preparar', 'redes:confirmar', 'redes:conectarYouTube', 'video:buscar'
] as const

const eventos = ['flow:aviso', 'flow:descarga', 'eleven:descarga', 'eleven:tiempos', 'puente:subida', 'puente:flow', 'puente:reel', 'puente:eleven', 'puente:vista'] as const

contextBridge.exposeInMainWorld('mesa', {
  llamar: (canal: (typeof canales)[number], ...args: unknown[]) => {
    if (!canales.includes(canal)) throw new Error(`Canal no permitido: ${canal}`)
    return ipcRenderer.invoke(canal, ...args)
  },
  escuchar: (canal: (typeof eventos)[number], fn: (dato: unknown) => void) => {
    if (!eventos.includes(canal)) throw new Error(`Evento no permitido: ${canal}`)
    const h = (_e: unknown, dato: unknown) => fn(dato)
    ipcRenderer.on(canal, h)
    return () => ipcRenderer.removeListener(canal, h)
  }
})
