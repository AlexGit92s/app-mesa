import { useEffect, useRef, useState } from 'react'
import { textoParaVoz } from '@shared/guion'
import { llamar } from '../api'
import type { ReelAbierto } from '../App'

export function Eleven({ abierto, pedido, alListo }: { abierto: ReelAbierto | null; pedido?: number; alListo?: () => void }) {
  const hueco = useRef<HTMLDivElement>(null)
  const [avisos, setAvisos] = useState<string[]>([])
  const [sesion, setSesion] = useState<boolean | null>(null)
  const avisar = (m: string) => setAvisos((a) => [m, ...a].slice(0, 30))

  useEffect(() => {
    const el = hueco.current
    if (!el) return
    const caja = () => { const r = el.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), width: Math.round(r.width), height: Math.round(r.height) } }
    llamar('eleven:abrir', caja()).catch((e) => avisar(e.message))
    const obs = new ResizeObserver(() => llamar('eleven:mover', caja()).catch(() => {}))
    obs.observe(el)
    const t = setInterval(() => llamar<boolean>('eleven:sesion').then(setSesion).catch(() => {}), 5000)
    const q1 = window.mesa.escuchar('eleven:descarga', (d) => {
      const x = d as { nombre: string; estado: string }
      avisar(x.estado === 'completed' ? `Voz guardada como ${x.nombre}. Sacando los tiempos de cada palabra…` : `Descarga ${x.estado}: ${x.nombre}`)
    })
    const q2 = window.mesa.escuchar('eleven:tiempos', (d) => {
      const x = d as { error?: string; metodo?: string; segundos?: number; palabras?: number; aviso?: string }
      if (x.error) avisar(`No pude sacar los tiempos: ${x.error}`)
      else {
        avisar(x.metodo === 'estimado' ? (x.aviso ?? 'Tiempos estimados.') : `Tiempos listos con ${x.metodo === 'whisper' ? 'Whisper' : 'ElevenLabs'}: ${x.palabras} palabras, ${x.segundos} s.`)
        alListo?.()
      }
    })
    return () => { obs.disconnect(); clearInterval(t); q1(); q2(); llamar('eleven:ocultar').catch(() => {}) }
  }, [])

  useEffect(() => { llamar('eleven:destino', abierto?.ruta ?? null).catch(() => {}) }, [abierto?.ruta])

  const pegar = async () => {
    if (!abierto) return
    const r = await llamar<{ ok: boolean; motivo?: string }>('eleven:llenar', abierto.ruta)
    avisar(r.ok ? 'Guion pegado. Elige la voz, dale a generar y luego descarga: la app guarda la voz en el reel.' : (r.motivo ?? 'No pude pegar el guion.'))
  }

  // Tu IA lo pidió por MCP, o vienes del reel guiado: se espera a que cargue la página y se pega.
  useEffect(() => {
    if (!pedido || !abierto) return
    const t = setTimeout(() => { pegar().catch((e) => avisar(e.message)) }, 3000)
    return () => clearTimeout(t)
  }, [pedido, abierto?.ruta])

  const texto = abierto?.reel.guion ? textoParaVoz(abierto.reel.guion.guion) : ''

  return (
    <div>
      <div className="fila" style={{ marginBottom: 8 }}>
        <h2 style={{ margin: 0, flex: 1 }}>Voz en ElevenLabs (tu suscripción)</h2>
        <span className={sesion ? 'ok' : 'aviso'}>{sesion === null ? '' : sesion ? 'Sesión de ElevenLabs iniciada' : 'Inicia sesión en ElevenLabs aquí abajo'}</span>
        <button className="b" onClick={() => llamar('eleven:recargar')}>Recargar</button>
        <button className="b" onClick={() => llamar('eleven:inspeccionar')}>Inspeccionar</button>
      </div>
      <div className="flow">
        <div className="lista tarjeta">
          {!abierto?.reel.guion && <p className="suave">Abre un reel con guion para pegarlo aquí.</p>}
          {abierto?.reel.guion && (<>
            <p className="suave">La app pega el guion con sus etiquetas de emoción. Tú eliges la voz, generas y descargas; la descarga queda como voice.mp3 del reel y los tiempos salen solos.</p>
            <div className="fila">
              <button className="b p" onClick={() => pegar().catch((e) => avisar(e.message))}>Pegar guion en ElevenLabs</button>
              <button className="b" onClick={() => llamar('eleven:copiar', abierto.ruta, false).then(() => avisar('Guion copiado. Pégalo con Ctrl+V.'))}>Copiar guion</button>
              <button className="b" title="Copia el guion y abre ElevenLabs en tu navegador normal" onClick={() => llamar('eleven:copiar', abierto.ruta, true).then(() => avisar('Guion copiado y ElevenLabs abierto en tu navegador. Si descargas allá, usa "Sacar tiempos" con ese archivo.'))}>Abrir fuera</button>
            </div>
            <button className="b" style={{ marginTop: 8 }} onClick={() => llamar<{ metodo: string; aviso: string; palabras: number }>('voz:tiempos', abierto.ruta).then((x) => { avisar(x.aviso || `Tiempos listos (${x.metodo}): ${x.palabras} palabras.`); alListo?.() }).catch((e) => avisar(e.message))}>Sacar tiempos de voice.mp3 otra vez</button>
            <h3>Texto que se pega</h3>
            <div className="estado" style={{ maxHeight: 260, overflow: 'auto', fontSize: 12 }}>{texto}</div>
          </>)}
          <h3>Avisos</h3>
          {avisos.map((a, i) => <div key={i} className="suave">{a}</div>)}
        </div>
        <div className="hueco" ref={hueco}>Cargando ElevenLabs…</div>
      </div>
    </div>
  )
}
