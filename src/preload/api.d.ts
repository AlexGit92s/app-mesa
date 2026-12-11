export type Respuesta<T> = { ok: true; valor: T } | { ok: false; error: string }

declare global {
  interface Window {
    mesa: {
      llamar: <T = unknown>(canal: string, ...args: unknown[]) => Promise<Respuesta<T>>
      escuchar: (canal: 'flow:aviso' | 'flow:descarga' | 'puente:subida' | 'puente:flow' | 'puente:reel', fn: (dato: unknown) => void) => () => void
    }
  }
}
export {}
