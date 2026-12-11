import { useEffect, useState } from 'react'
import type { Mesa, Reel } from '@shared/types'
import { llamar } from './api'
import { Accesos } from './pages/Accesos'
import { Mesas } from './pages/Mesas'
import { Reels } from './pages/Reels'
import { Flow, type PedidoFlow } from './pages/Flow'
import { Publicar, type Borrador } from './pages/Publicar'
import { Guiado } from './pages/Guiado'
import { Eleven } from './pages/Eleven'
import { Vista } from './pages/Vista'

export type Pagina = 'accesos' | 'mesas' | 'guiado' | 'reels' | 'flow' | 'eleven' | 'vista' | 'publicar'
export interface ReelAbierto { ruta: string; reel: Reel }

export function App() {
  const [pagina, setPagina] = useState<Pagina>('accesos')
  const [mesas, setMesas] = useState<Mesa[]>([])
  const [mesaId, setMesaId] = useState('')
  const [abierto, setAbierto] = useState<ReelAbierto | null>(null)
  const [pedidoFlow, setPedidoFlow] = useState<PedidoFlow | null>(null)
  const [borradorIA, setBorradorIA] = useState<Borrador | null>(null)
  const [pedidoEleven, setPedidoEleven] = useState(0)
  const [vezVista, setVezVista] = useState(0)

  // Lo que pide tu IA desde Claude Code o Codex (MCP) llega aquí.
  useEffect(() => {
    const abrir = (ruta: string) => llamar<ReelAbierto>('reels:abrir', ruta).then((r) => { setAbierto(r); setMesaId(r.reel.mesaId); return r })
    const q1 = window.mesa.escuchar('puente:reel', (d) => {
      const { ruta } = d as { ruta: string }
      setAbierto((a) => { if (a?.ruta === ruta) abrir(ruta).catch(() => {}); return a })
    })
    const q2 = window.mesa.escuchar('puente:flow', (d) => {
      const x = d as { ruta: string; numero: number; prompt: string }
      abrir(x.ruta).then(() => { setPagina('flow'); setPedidoFlow({ numero: x.numero, prompt: x.prompt, vez: Date.now() }) }).catch(() => {})
    })
    const q3 = window.mesa.escuchar('puente:subida', (d) => {
      const x = d as { ruta: string; borrador: Borrador }
      abrir(x.ruta).then(() => { setPagina('publicar'); setBorradorIA(x.borrador) }).catch(() => {})
    })
    const q4 = window.mesa.escuchar('puente:eleven', (d) => {
      const x = d as { ruta: string }
      abrir(x.ruta).then(() => { setPagina('eleven'); setPedidoEleven(Date.now()) }).catch(() => {})
    })
    const q5 = window.mesa.escuchar('puente:vista', (d) => {
      const x = d as { ruta: string }
      abrir(x.ruta).then(() => { setPagina('vista'); setVezVista(Date.now()) }).catch(() => {})
    })
    return () => { q1(); q2(); q3(); q4(); q5() }
  }, [])

  const cargarMesas = async () => {
    const m = await llamar<Mesa[]>('mesas:leer')
    setMesas(m)
    if (!mesaId && m[0]) setMesaId(m[0].id)
  }
  useEffect(() => { cargarMesas().catch(() => {}) }, [])

  const ir = (p: Pagina) => setPagina(p)
  const mesa = mesas.find((m) => m.id === mesaId) ?? null

  return (
    <div className="app">
      <nav>
        <h1>Mesa Studio</h1>
        {([['accesos', 'Accesos'], ['mesas', 'Mesas'], ['guiado', 'Reel guiado'], ['reels', 'Guion'], ['flow', 'Imágenes (Flow)'], ['eleven', 'Voz (ElevenLabs)'], ['vista', 'Vista previa'], ['publicar', 'Revisar y subir']] as const).map(([id, txt]) => (
          <button key={id} className={pagina === id ? 'activo' : ''} onClick={() => ir(id)}>{txt}</button>
        ))}
        <div className="reel-actual">{abierto ? <>Reel: <b>{abierto.reel.guion?.titulo ?? abierto.reel.id}</b></> : 'Sin reel abierto'}</div>
      </nav>
      <main>
        {pagina === 'accesos' && <Accesos />}
        {pagina === 'mesas' && <Mesas mesas={mesas} alGuardar={setMesas} />}
        {pagina === 'guiado' && <Guiado mesas={mesas} mesa={mesa} setMesaId={setMesaId} abierto={abierto} setAbierto={setAbierto} irA={ir} pegarEnEleven={() => setPedidoEleven(Date.now())} />}
        {pagina === 'reels' && <Reels mesas={mesas} mesa={mesa} setMesaId={setMesaId} abierto={abierto} setAbierto={setAbierto} />}
        {pagina === 'flow' && <Flow abierto={abierto} pedido={pedidoFlow} />}
        {pagina === 'eleven' && <Eleven abierto={abierto} pedido={pedidoEleven} alListo={() => abierto && llamar<ReelAbierto>('reels:abrir', abierto.ruta).then(setAbierto).catch(() => {})} />}
        {pagina === 'vista' && <Vista abierto={abierto} vez={vezVista} />}
        {pagina === 'publicar' && <Publicar abierto={abierto} setAbierto={setAbierto} externo={borradorIA} limpiarExterno={() => setBorradorIA(null)} />}
      </main>
    </div>
  )
}
