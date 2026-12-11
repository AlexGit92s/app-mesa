export type Respuesta<T> = { ok: true; valor: T } | { ok: false; error: string }

export type Evento = 'flow:aviso' | 'flow:descarga' | 'eleven:descarga' | 'eleven:tiempos' | 'puente:subida' | 'puente:flow' | 'puente:reel' | 'puente:eleven' | 'puente:vista'

declare global {
  interface Window {
    mesa: {
      llamar: <T = unknown>(canal: string, ...args: unknown[]) => Promise<Respuesta<T>>
      escuchar: (canal: Evento, fn: (dato: unknown) => void) => () => void
    }
  }
}
export {}
