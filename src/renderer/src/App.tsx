import { useEffect, useState } from 'react'
import type { Mesa, Reel } from '@shared/types'
import { llamar } from './api'
import { Accesos } from './pages/Accesos'
import { Mesas } from './pages/Mesas'
import { Reels } from './pages/Reels'
import { Flow } from './pages/Flow'
import { Publicar } from './pages/Publicar'

export type Pagina = 'accesos' | 'mesas' | 'reels' | 'flow' | 'publicar'
export interface ReelAbierto { ruta: string; reel: Reel }

export function App() {
  const [pagina, setPagina] = useState<Pagina>('accesos')
  const [mesas, setMesas] = useState<Mesa[]>([])
  const [mesaId, setMesaId] = useState('')
  const [abierto, setAbierto] = useState<ReelAbierto | null>(null)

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
        {([['accesos', '1 · Accesos'], ['mesas', '2 · Mesas'], ['reels', '3 · Guion y voz'], ['flow', '4 · Flow'], ['publicar', '5 · Revisar y subir']] as const).map(([id, txt]) => (
          <button key={id} className={pagina === id ? 'activo' : ''} onClick={() => ir(id)}>{txt}</button>
        ))}
        <div className="reel-actual">{abierto ? <>Reel: <b>{abierto.reel.guion?.titulo ?? abierto.reel.id}</b></> : 'Sin reel abierto'}</div>
      </nav>
      <main>
        {pagina === 'accesos' && <Accesos />}
        {pagina === 'mesas' && <Mesas mesas={mesas} alGuardar={setMesas} />}
        {pagina === 'reels' && <Reels mesas={mesas} mesa={mesa} setMesaId={setMesaId} abierto={abierto} setAbierto={setAbierto} />}
        {pagina === 'flow' && <Flow abierto={abierto} />}
        {pagina === 'publicar' && <Publicar abierto={abierto} setAbierto={setAbierto} />}
      </main>
    </div>
  )
}
