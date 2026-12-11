import { useState } from 'react'
import type { ComponenteKit, Mesa } from '@shared/types'
import { llamar } from '../api'

const nueva = (): Mesa => ({
  id: `mesa-${Date.now().toString(36)}`, nombre: 'Nueva mesa', pagina: '', idioma: 'es', estilo: '', reglasExtra: [], kit: [], vozId: '', duracionObjetivoSeg: 90
})

export function Mesas({ mesas, alGuardar }: { mesas: Mesa[]; alGuardar: (m: Mesa[]) => void }) {
  const [lista, setLista] = useState<Mesa[]>(mesas)
  const [sel, setSel] = useState(0)
  const [kitTexto, setKitTexto] = useState(JSON.stringify(mesas[0]?.kit ?? [], null, 2))
  const [msg, setMsg] = useState('')
  const m = lista[sel]

  const cambiar = (c: Partial<Mesa>) => setLista((l) => l.map((x, i) => (i === sel ? { ...x, ...c } : x)))
  const elegir = (i: number) => { setSel(i); setKitTexto(JSON.stringify(lista[i]?.kit ?? [], null, 2)) }

  const guardar = async () => {
    try {
      const kit = JSON.parse(kitTexto) as ComponenteKit[]
      const final = lista.map((x, i) => (i === sel ? { ...x, kit } : x))
      alGuardar(await llamar('mesas:guardar', final))
      setLista(final)
      setMsg('Mesas guardadas en tu carpeta de trabajo (mesas.json).')
    } catch (e) { setMsg(`No se guardó: ${(e as Error).message}`) }
  }

  const importar = async () => {
    const kit = await llamar<ComponenteKit[] | null>('mesas:importarKit')
    if (!kit) return
    const actual = JSON.parse(kitTexto) as ComponenteKit[]
    const nombres = new Set(actual.map((k) => k.nombre))
    const junto = [...actual, ...kit.filter((k) => !nombres.has(k.nombre))]
    setKitTexto(JSON.stringify(junto, null, 2))
    setMsg(`Encontré ${kit.length} componentes; agregué ${junto.length - actual.length} nuevos. Revisa y guarda.`)
  }

  return (
    <div>
      <h2>Mesas</h2>
      <p className="suave">Una mesa por página. Tu guía de estilo se queda en tu computadora.</p>
      <div className="fila">
        {lista.map((x, i) => <button key={x.id} className={`b ${i === sel ? 'p' : ''}`} onClick={() => elegir(i)}>{x.nombre}</button>)}
        <button className="b" onClick={() => { setLista((l) => [...l, nueva()]); elegir(lista.length) }}>+ Nueva mesa</button>
      </div>
      {m && (
        <div className="tarjeta" style={{ marginTop: 12 }}>
          <label>Nombre</label><input value={m.nombre} onChange={(e) => cambiar({ nombre: e.target.value })} />
          <label>Página de Facebook</label><input value={m.pagina} onChange={(e) => cambiar({ pagina: e.target.value })} />
          <div className="fila">
            <div style={{ flex: 1 }}><label>Idioma</label><input value={m.idioma} onChange={(e) => cambiar({ idioma: e.target.value })} /></div>
            <div style={{ flex: 1 }}><label>Duración objetivo (s)</label><input type="number" value={m.duracionObjetivoSeg} onChange={(e) => cambiar({ duracionObjetivoSeg: Number(e.target.value) })} /></div>
            <div style={{ flex: 2 }}><label>Voice ID de ElevenLabs para esta mesa (vacío = el general)</label><input value={m.vozId} onChange={(e) => cambiar({ vozId: e.target.value })} /></div>
          </div>
          <label>Guía de estilo / prompt maestro</label>
          <textarea style={{ minHeight: 200 }} value={m.estilo} onChange={(e) => cambiar({ estilo: e.target.value })} />
          <label>Reglas propias (una por línea; salen en el chequeo antes de subir)</label>
          <textarea value={m.reglasExtra.join('\n')} onChange={(e) => cambiar({ reglasExtra: e.target.value.split('\n').filter((x) => x.trim()) })} />
          <label>Kit de gráficos de Remotion (JSON). La lista cambia: impórtala de tu proyecto cuando el CLI cree componentes nuevos.</label>
          <textarea style={{ minHeight: 180, fontFamily: 'monospace' }} value={kitTexto} onChange={(e) => setKitTexto(e.target.value)} />
          <div className="fila" style={{ marginTop: 8 }}>
            <button className="b" onClick={importar}>Importar kit desde un proyecto Remotion</button>
            <button className="b p" onClick={guardar}>Guardar mesas</button>
          </div>
        </div>
      )}
      {msg && <div className="estado">{msg}</div>}
    </div>
  )
}
