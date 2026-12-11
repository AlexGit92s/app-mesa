import { useEffect, useState } from 'react'
import { duracionEstimada } from '@shared/guion'
import { NOMBRE_PROVEEDOR } from '@shared/proveedores'
import type { GuionReel, LineaGuion, Mesa, ProveedorIA, Recurso, Reel } from '@shared/types'
import { llamar } from '../api'
import type { ReelAbierto } from '../App'

interface Props {
  mesas: Mesa[]
  mesa: Mesa | null
  setMesaId: (id: string) => void
  abierto: ReelAbierto | null
  setAbierto: (r: ReelAbierto | null) => void
}

export function Reels({ mesas, mesa, setMesaId, abierto, setAbierto }: Props) {
  const [lista, setLista] = useState<ReelAbierto[]>([])
  const [idea, setIdea] = useState('')
  const [proveedor, setProveedor] = useState<ProveedorIA>('claude-cli')
  const [instruccion, setInstruccion] = useState('')
  const [ocupado, setOcupado] = useState('')
  const [msg, setMsg] = useState('')

  useEffect(() => {
    llamar<Record<string, unknown>>('ajustes:leer').then((a) => setProveedor(a.proveedor as ProveedorIA)).catch(() => {})
  }, [])
  useEffect(() => {
    if (mesa) llamar<ReelAbierto[]>('reels:listar', mesa.id).then(setLista).catch((e) => setMsg(e.message))
  }, [mesa?.id, abierto?.ruta])

  const tarea = async (nombre: string, fn: () => Promise<void>) => {
    setOcupado(nombre); setMsg('')
    try { await fn() } catch (e) { setMsg((e as Error).message) } finally { setOcupado('') }
  }

  const escribir = () => tarea('Escribiendo el guion…', async () => {
    const r = await llamar<ReelAbierto>('reels:escribir', mesa!.id, idea, proveedor)
    setAbierto(r); setIdea('')
    setMsg(`Listo. Carpeta del reel: ${r.ruta}`)
  })

  const ajustar = () => tarea('Ajustando…', async () => {
    const reel = await llamar<Reel>('reels:ajustar', abierto!.ruta, instruccion, proveedor)
    setAbierto({ ...abierto!, reel }); setInstruccion('')
  })

  const guardar = (cambios: Partial<Reel>) => tarea('Guardando…', async () => {
    const reel = await llamar<Reel>('reels:guardar', abierto!.ruta, cambios)
    setAbierto({ ...abierto!, reel })
  })

  const voz = () => tarea('Generando la voz en ElevenLabs…', async () => {
    const r = await llamar<{ segundos: number; palabras: number }>('voz:generar', abierto!.ruta)
    setMsg(`Voz lista: ${r.segundos} s, ${r.palabras} palabras con tiempo. Guardé voice.mp3, alignment.json y words.json.`)
    const reel = await llamar<Reel>('reels:guardar', abierto!.ruta, {})
    setAbierto({ ...abierto!, reel })
  })

  const tiempos = () => tarea('Sacando tiempos por palabra…', async () => {
    const archivo = await llamar<string | null>('archivo:elegir', 'audio')
    if (!archivo) return
    const r = await llamar<{ segundos: number; palabras: number }>('voz:tiempos', abierto!.ruta, archivo)
    setMsg(`Tiempos listos: ${r.palabras} palabras, ${r.segundos} s. Copia ese audio a la carpeta del reel como voice.mp3.`)
  })

  const g = abierto?.reel.guion ?? null
  const cambiarLinea = (i: number, c: Partial<LineaGuion>) => {
    if (!g || !abierto) return
    const guion: GuionReel = { ...g, guion: g.guion.map((l, k) => (k === i ? { ...l, ...c } : l)) }
    setAbierto({ ...abierto, reel: { ...abierto.reel, guion } })
  }

  const recursos = abierto?.reel.recursos ?? []
  const cambiarRecursos = (r: Recurso[]) => abierto && setAbierto({ ...abierto, reel: { ...abierto.reel, recursos: r } })

  return (
    <div>
      <h2>Guion y voz</h2>
      <div className="tarjeta">
        <div className="fila">
          <div style={{ flex: 1 }}><label>Mesa</label>
            <select value={mesa?.id ?? ''} onChange={(e) => setMesaId(e.target.value)}>{mesas.map((m) => <option key={m.id} value={m.id}>{m.nombre}</option>)}</select>
          </div>
          <div style={{ flex: 1 }}><label>IA que escribe</label>
            <select value={proveedor} onChange={(e) => setProveedor(e.target.value as ProveedorIA)}>{Object.entries(NOMBRE_PROVEEDOR).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
          </div>
          <div style={{ flex: 2 }}><label>Reels de esta mesa</label>
            <select value={abierto?.ruta ?? ''} onChange={(e) => setAbierto(lista.find((x) => x.ruta === e.target.value) ?? null)}>
              <option value="">— nuevo —</option>
              {lista.map((x) => <option key={x.ruta} value={x.ruta}>{x.reel.guion?.titulo ?? x.reel.id}</option>)}
            </select>
          </div>
        </div>
        {!abierto && (<>
          <label>Idea o caso</label>
          <textarea value={idea} onChange={(e) => setIdea(e.target.value)} placeholder="Cuenta la historia en pocas líneas: quién, qué pasó, el giro." />
          <div className="fila" style={{ marginTop: 8 }}><button className="b p" disabled={!idea.trim() || !mesa || Boolean(ocupado)} onClick={escribir}>Escribir el reel</button></div>
        </>)}
      </div>

      {ocupado && <div className="estado aviso">{ocupado}</div>}
      {msg && <div className="estado">{msg}</div>}

      {abierto && g && (<>
        <div className="tarjeta">
          <div className="fila"><h3 style={{ margin: 0, flex: 1 }}>{g.titulo}</h3>
            <span className="suave">{abierto.reel.vozSegundos ? `${abierto.reel.vozSegundos} s de voz` : `≈ ${duracionEstimada(g.guion)} s estimados`}</span>
            <button className="b" onClick={() => llamar('carpeta:abrir', abierto.ruta)}>Abrir carpeta</button>
          </div>
          <label>Gancho (cuadro 0)</label><div>{g.gancho.lineas.join(' / ')}</div>
          <h3>Guion</h3>
          {g.guion.map((l, i) => (
            <div className="linea" key={i}>
              <input value={l.hablante} onChange={(e) => cambiarLinea(i, { hablante: e.target.value })} />
              <input value={l.emocion} onChange={(e) => cambiarLinea(i, { emocion: e.target.value })} />
              <input value={l.texto} onChange={(e) => cambiarLinea(i, { texto: e.target.value })} />
              <select value={l.marca} onChange={(e) => cambiarLinea(i, { marca: e.target.value as LineaGuion['marca'] })}>
                <option value="ninguna">—</option><option value="golpe">golpe</option><option value="salto">salto</option>
              </select>
            </div>
          ))}
          <div className="fila"><button className="b" onClick={() => guardar({ guion: g })}>Guardar cambios a mano</button></div>
          <label>Pedirle cambios a la IA</label>
          <textarea value={instruccion} onChange={(e) => setInstruccion(e.target.value)} placeholder="Ej.: el gancho más directo, quita el segundo diálogo, final más triste." />
          <div className="fila" style={{ marginTop: 8 }}><button className="b" disabled={!instruccion.trim() || Boolean(ocupado)} onClick={ajustar}>Ajustar con IA</button></div>
        </div>

        <div className="tarjeta">
          <h3 style={{ marginTop: 0 }}>Voz</h3>
          <div className="fila">
            <button className="b p" disabled={Boolean(ocupado)} onClick={voz}>Generar voz con ElevenLabs</button>
            <button className="b" disabled={Boolean(ocupado)} onClick={tiempos}>Ya tengo el audio: sacar tiempos</button>
          </div>
          <p className="suave">Con la voz lista, timeline.json usa los tiempos reales de cada palabra.</p>
        </div>

        <div className="tarjeta">
          <h3 style={{ marginTop: 0 }}>Recursos y licencias</h3>
          <p className="suave">Anota de dónde sale cada imagen, clip o música. El chequeo antes de subir lo revisa.</p>
          {recursos.map((r, i) => (
            <div className="fila" key={i} style={{ marginBottom: 6 }}>
              <input style={{ flex: 2 }} value={r.archivo} onChange={(e) => cambiarRecursos(recursos.map((x, k) => (k === i ? { ...x, archivo: e.target.value } : x)))} />
              <select style={{ flex: 1 }} value={r.tipo} onChange={(e) => cambiarRecursos(recursos.map((x, k) => (k === i ? { ...x, tipo: e.target.value as Recurso['tipo'] } : x)))}>
                {['imagen', 'video', 'musica', 'sfx', 'voz'].map((t) => <option key={t}>{t}</option>)}
              </select>
              <select style={{ flex: 1 }} value={r.origen} onChange={(e) => cambiarRecursos(recursos.map((x, k) => (k === i ? { ...x, origen: e.target.value as Recurso['origen'] } : x)))}>
                {['generado-ia', 'propio', 'banco-libre', 'licenciado', 'desconocido'].map((t) => <option key={t}>{t}</option>)}
              </select>
              <input style={{ flex: 2 }} placeholder="licencia" value={r.licencia} onChange={(e) => cambiarRecursos(recursos.map((x, k) => (k === i ? { ...x, licencia: e.target.value } : x)))} />
              <button className="b" onClick={() => cambiarRecursos(recursos.filter((_, k) => k !== i))}>×</button>
            </div>
          ))}
          <div className="fila">
            <button className="b" onClick={() => cambiarRecursos([...recursos, { archivo: '', tipo: 'musica', origen: 'licenciado', licencia: '', atribucion: '' }])}>+ Recurso</button>
            <button className="b" onClick={() => cambiarRecursos([...recursos, { archivo: 'images/*', tipo: 'imagen', origen: 'generado-ia', licencia: 'Google Flow', atribucion: '' }])}>+ Imágenes de Flow</button>
            <button className="b p" onClick={() => guardar({ recursos })}>Guardar recursos</button>
          </div>
        </div>

        <div className="tarjeta">
          <h3 style={{ marginTop: 0 }}>Para la consola (Remotion)</h3>
          <p className="suave">En la carpeta del reel ya están script.md, flow-prompts.md, timeline.json, kit.json y la skill motor. Abre Claude CLI ahí y dile: "arma el reel con la skill motor".</p>
          <button className="b" onClick={() => tarea('Exportando…', async () => { const f = await llamar<string[]>('reels:exportar', abierto.ruta); setMsg(`Actualizado: ${f.join(', ')}`) })}>Volver a exportar</button>
        </div>
      </>)}
    </div>
  )
}
