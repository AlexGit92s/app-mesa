import { useEffect, useRef, useState } from 'react'
import { llamar } from '../api'
import type { ReelAbierto } from '../App'

export interface PedidoFlow { numero: number; prompt: string; vez: number }

export function Flow({ abierto, pedido }: { abierto: ReelAbierto | null; pedido?: PedidoFlow | null }) {
  const hueco = useRef<HTMLDivElement>(null)
  const [avisos, setAvisos] = useState<string[]>([])
  const [sesion, setSesion] = useState<boolean | null>(null)
  const [actual, setActual] = useState<number | null>(null)
  const avisar = (m: string) => setAvisos((a) => [m, ...a].slice(0, 30))

  // La vista de Flow se dibuja encima del hueco y sigue su tamaño.
  useEffect(() => {
    const el = hueco.current
    if (!el) return
    const caja = () => { const r = el.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), width: Math.round(r.width), height: Math.round(r.height) } }
    llamar('flow:abrir', caja()).catch((e) => avisar(e.message))
    const obs = new ResizeObserver(() => llamar('flow:mover', caja()).catch(() => {}))
    obs.observe(el)
    const t = setInterval(() => llamar<boolean>('flow:sesion').then(setSesion).catch(() => {}), 5000)
    const quitar1 = window.mesa.escuchar('flow:aviso', (m) => avisar(String(m)))
    const quitar2 = window.mesa.escuchar('flow:descarga', (d) => { const x = d as { nombre: string; estado: string }; avisar(`Descarga ${x.estado === 'completed' ? 'guardada' : x.estado}: ${x.nombre}`) })
    return () => { obs.disconnect(); clearInterval(t); quitar1(); quitar2(); llamar('flow:ocultar').catch(() => {}) }
  }, [])

  useEffect(() => { llamar('flow:destino', abierto?.ruta ?? null).catch(() => {}) }, [abierto?.ruta])

  const escenas = abierto?.reel.guion?.escenas ?? []
  const personajes = abierto?.reel.guion?.personajes ?? []

  const llenar = async (numero: number | null, texto: string) => {
    setActual(numero)
    if (abierto && numero) await llamar('flow:destino', abierto.ruta, numero)
    const r = await llamar<{ ok: boolean; motivo?: string }>('flow:llenar', texto)
    avisar(r.ok ? `Prompt ${numero ?? ''} escrito. Revisa y dale a generar en Flow.` : (r.motivo ?? 'No pude escribir el prompt.'))
  }

  // Tu IA pidió llenar una escena por MCP: se espera a que Flow cargue y se escribe el prompt. Generar lo decides tú.
  useEffect(() => {
    if (!pedido) return
    avisar(`Tu IA pidió la escena ${pedido.numero}.`)
    const t = setTimeout(() => { llenar(pedido.numero, pedido.prompt).catch((e) => avisar(e.message)) }, 2500)
    return () => clearTimeout(t)
  }, [pedido?.vez])

  return (
    <div>
      <div className="fila" style={{ marginBottom: 8 }}>
        <h2 style={{ margin: 0, flex: 1 }}>Google Flow</h2>
        <span className={sesion ? 'ok' : 'aviso'}>{sesion === null ? '' : sesion ? 'Sesión de Google iniciada' : 'Inicia sesión en Flow aquí abajo'}</span>
        <button className="b" onClick={() => llamar('flow:recargar')}>Recargar</button>
        <button className="b" onClick={() => llamar('flow:inspeccionar')}>Inspeccionar</button>
      </div>
      <div className="flow">
        <div className="lista tarjeta">
          {!abierto && <p className="suave">Abre un reel en "Guion y voz" para ver sus escenas.</p>}
          {abierto && (<>
            <p className="suave">Semiautomático: la app escribe el prompt, tú revisas y le das a generar. Lo que descargues en Flow va a images/ con el número de la escena.</p>
            <div className="fila">
              <button className="b" onClick={() => llamar('flow:lote', abierto.ruta).catch((e) => avisar(e.message))}>Lote automático</button>
              <button className="b" onClick={() => llamar('flow:parar')}>Parar</button>
            </div>
            {personajes.length > 0 && <h3>Avatares</h3>}
            {personajes.map((p, i) => (
              <div className="escena" key={p.nombre}>
                <b>A{i + 1}</b><div><b>{p.nombre}</b><div className="suave">{p.descripcionVisual.slice(0, 120)}…</div></div>
                <div><button className="b" onClick={() => llenar(null, p.descripcionVisual)}>Llenar</button></div>
              </div>
            ))}
            <h3>Escenas</h3>
            {escenas.map((e) => (
              <div className="escena" key={e.numero} style={actual === e.numero ? { background: '#232a33' } : undefined}>
                <b>{String(e.numero).padStart(2, '0')}</b>
                <div><div>{e.ancla}</div><div className="suave">{e.promptImagen.slice(0, 110)}…</div></div>
                <div className="fila" style={{ flexDirection: 'column' }}>
                  <button className="b" onClick={() => llenar(e.numero, e.promptImagen)}>Llenar</button>
                  <button className="b" title="Copia el prompt y abre Flow en tu navegador" onClick={() => { llamar('flow:copiar', e.promptImagen); avisar(`Prompt ${e.numero} copiado.`) }}>Copiar</button>
                </div>
              </div>
            ))}
          </>)}
          <h3>Avisos</h3>
          {avisos.map((a, i) => <div key={i} className="suave">{a}</div>)}
        </div>
        <div className="hueco" ref={hueco}>Cargando Flow…</div>
      </div>
    </div>
  )
}
