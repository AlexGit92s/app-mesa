import { useEffect, useState } from 'react'
import { ideaComoPedido, type Idea, type RespuestaIdeas, type TurnoIdeas } from '@shared/ideas'
import { NOMBRE_PROVEEDOR } from '@shared/proveedores'
import type { Mesa, ProveedorIA } from '@shared/types'
import { llamar } from '../api'
import type { Pagina, ReelAbierto } from '../App'

interface Archivos { voz: boolean; palabras: boolean; musica: boolean; imagenes: string[]; video: string | null }

interface Props {
  mesas: Mesa[]
  mesa: Mesa | null
  setMesaId: (id: string) => void
  abierto: ReelAbierto | null
  setAbierto: (r: ReelAbierto | null) => void
  irA: (p: Pagina) => void
  pegarEnEleven: () => void
}

const PASOS = ['Idea', 'Guion', 'Imágenes', 'Voz', 'Vista previa'] as const

/** El reel de punta a punta: pensar ideas con la IA, aceptar una, guion, imágenes en Flow, voz en ElevenLabs y vista previa. */
export function Guiado({ mesas, mesa, setMesaId, abierto, setAbierto, irA, pegarEnEleven }: Props) {
  const [paso, setPaso] = useState(abierto?.reel.guion ? 1 : 0)
  const [proveedor, setProveedor] = useState<ProveedorIA>('claude-cli')
  const [charla, setCharla] = useState<TurnoIdeas[]>([])
  const [ideas, setIdeas] = useState<Idea[]>([])
  const [texto, setTexto] = useState('')
  const [ocupado, setOcupado] = useState('')
  const [msg, setMsg] = useState('')
  const [archivos, setArchivos] = useState<Archivos | null>(null)

  useEffect(() => { llamar<Record<string, unknown>>('ajustes:leer').then((a) => setProveedor(a.proveedor as ProveedorIA)).catch(() => {}) }, [])
  useEffect(() => {
    if (!abierto) { setArchivos(null); return }
    const leer = () => llamar<Archivos>('reels:archivos', abierto.ruta).then(setArchivos).catch(() => {})
    leer()
    const t = setInterval(leer, 4000)
    return () => clearInterval(t)
  }, [abierto?.ruta])

  const tarea = async (nombre: string, fn: () => Promise<void>) => {
    setOcupado(nombre); setMsg('')
    try { await fn() } catch (e) { setMsg((e as Error).message) } finally { setOcupado('') }
  }

  const hablar = () => tarea('La IA está pensando ideas…', async () => {
    if (!mesa) throw new Error('Elige una mesa primero.')
    const nueva: TurnoIdeas[] = texto.trim() ? [...charla, { quien: 'tu', texto: texto.trim() }] : charla
    const r = await llamar<RespuestaIdeas>('ideas:proponer', mesa.id, nueva, proveedor)
    const resumenIdeas = r.ideas.map((i, n) => `${n + 1}. ${i.titulo}: ${i.gancho}`).join('\n')
    setCharla([...nueva, { quien: 'ia', texto: [r.mensaje, resumenIdeas].filter(Boolean).join('\n') }])
    if (r.ideas.length) setIdeas(r.ideas)
    setTexto('')
  })

  const aceptar = (idea: Idea) => tarea(`Escribiendo el guion de "${idea.titulo}"…`, async () => {
    const r = await llamar<ReelAbierto>('reels:escribir', mesa!.id, ideaComoPedido(idea), proveedor)
    setAbierto(r)
    setPaso(1)
  })

  const ajustar = () => tarea('Ajustando el guion…', async () => {
    const reel = await llamar<ReelAbierto['reel']>('reels:ajustar', abierto!.ruta, texto, proveedor)
    setAbierto({ ruta: abierto!.ruta, reel })
    setTexto('')
  })

  const vozApi = () => tarea('Generando la voz por API…', async () => {
    const r = await llamar<{ segundos: number; palabras: number }>('voz:generar', abierto!.ruta)
    setMsg(`Voz lista: ${r.segundos} s, ${r.palabras} palabras con tiempo.`)
  })

  const g = abierto?.reel.guion
  const hecho = [Boolean(g), Boolean(g), Boolean(archivos?.imagenes.length), Boolean(archivos?.voz), false]

  return (
    <div>
      <h2>Reel guiado</h2>
      <div className="pasos">
        {PASOS.map((p, i) => (
          <button key={p} className={`${paso === i ? 'activo' : ''} ${hecho[i] ? 'hecho' : ''}`} disabled={i > 0 && !g} onClick={() => setPaso(i)}>
            {i + 1} · {p}{hecho[i] ? ' ✓' : ''}
          </button>
        ))}
      </div>
      {ocupado && <div className="estado aviso">{ocupado}</div>}
      {msg && <div className="estado">{msg}</div>}

      {paso === 0 && (
        <div className="tarjeta">
          <div className="fila">
            <div style={{ flex: 1 }}>
              <label>Mesa</label>
              <select value={mesa?.id ?? ''} onChange={(e) => setMesaId(e.target.value)}>
                {mesas.map((m) => <option key={m.id} value={m.id}>{m.nombre}</option>)}
              </select>
            </div>
            <div style={{ flex: 1 }}>
              <label>IA</label>
              <select value={proveedor} onChange={(e) => setProveedor(e.target.value as ProveedorIA)}>
                {Object.entries(NOMBRE_PROVEEDOR).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </div>
          </div>
          <h3>Pensemos ideas</h3>
          <div className="chat">
            {charla.length === 0 && <div className="suave">Escribe un tema, un caso o solo dale a "Proponer ideas". Puedes comentar las ideas y pedir otras hasta que una te guste.</div>}
            {charla.map((t, i) => <div key={i} className={t.quien} style={{ whiteSpace: 'pre-wrap' }}>{t.texto}</div>)}
          </div>
          <textarea value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Ej.: algo de casos sin resolver en hospitales, o: la 2 me gusta pero más corta" />
          <div className="fila" style={{ marginTop: 8 }}>
            <button className="b p" disabled={!!ocupado || !mesa} onClick={hablar}>{charla.length ? 'Responder' : 'Proponer ideas'}</button>
            {charla.length > 0 && <button className="b" disabled={!!ocupado} onClick={() => { setCharla([]); setIdeas([]) }}>Empezar de nuevo</button>}
          </div>
          {ideas.length > 0 && (<>
            <h3>Ideas</h3>
            <div className="ideas">
              {ideas.map((i) => (
                <div className="idea" key={i.titulo}>
                  <b>{i.titulo}</b>
                  <div className="aviso">"{i.gancho}"</div>
                  <div className="suave">{i.resumen}</div>
                  <button className="b" disabled={!!ocupado} onClick={() => aceptar(i)}>Acepto esta</button>
                </div>
              ))}
            </div>
          </>)}
        </div>
      )}

      {paso === 1 && g && (
        <div className="tarjeta">
          <b style={{ fontSize: 16 }}>{g.titulo}</b>
          <div className="aviso" style={{ margin: '6px 0' }}>{g.gancho.lineas.join(' / ')}</div>
          <div className="suave">{g.guion.length} líneas · {g.escenas.length} escenas</div>
          <div className="estado" style={{ maxHeight: 320, overflow: 'auto' }}>
            {g.guion.map((l, i) => (
              <div key={i}>
                <span className="suave">{l.hablante} [{l.emocion}]</span> {l.texto}
                {l.marca !== 'ninguna' && <b className="aviso"> [{l.marca.toUpperCase()}]</b>}
              </div>
            ))}
          </div>
          <label>¿Algo que cambiar?</label>
          <textarea value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Ej.: el gancho más fuerte, quita el segundo personaje" />
          <div className="fila" style={{ marginTop: 8 }}>
            <button className="b" disabled={!!ocupado || !texto.trim()} onClick={ajustar}>Ajustar</button>
            <button className="b p" onClick={() => setPaso(2)}>Se ve bien, sigue</button>
            <button className="b" onClick={() => irA('reels')}>Editar a mano</button>
          </div>
        </div>
      )}

      {paso === 2 && g && (
        <div className="tarjeta">
          <p>Imágenes en Flow: <b>{archivos?.imagenes.length ?? 0}</b> descargadas para {g.escenas.length} escenas.</p>
          <p className="suave">En la pestaña Flow, la app escribe el prompt de cada escena; tú revisas, generas y descargas. Cada descarga se guarda en images/ con el número de su escena.</p>
          <div className="fila">
            <button className="b p" onClick={() => irA('flow')}>Abrir Flow con las escenas</button>
            <button className="b" onClick={() => setPaso(3)}>Sigue con la voz</button>
          </div>
        </div>
      )}

      {paso === 3 && g && (
        <div className="tarjeta">
          <p>{archivos?.voz ? <span className="ok">Voz lista{archivos.palabras ? ' con tiempos por palabra' : ', sin tiempos todavía'}.</span> : <span className="aviso">Todavía no hay voz.</span>}</p>
          <div className="fila">
            <button className="b p" onClick={() => { pegarEnEleven(); irA('eleven') }}>Hacerla en la web de ElevenLabs (tu suscripción)</button>
            <button className="b" disabled={!!ocupado} onClick={vozApi}>Generarla por API (gasta créditos)</button>
            <button className="b" onClick={() => setPaso(4)}>Sigue a la vista previa</button>
          </div>
          <p className="suave">En la web: la app pega el guion, tú eliges la voz, generas y descargas. La descarga queda como voice.mp3 y los tiempos salen solos con tu clave de ElevenLabs o con Whisper.</p>
        </div>
      )}

      {paso === 4 && g && (
        <div className="tarjeta">
          <p>Mira cómo quedaría con las imágenes, la voz y los cortes según la voz.</p>
          <div className="fila">
            <button className="b p" onClick={() => irA('vista')}>Ver la vista previa</button>
            <button className="b" onClick={() => irA('publicar')}>Revisar reglas y subir</button>
          </div>
          <p className="suave">Subir a redes siempre te pide confirmar, y la etiqueta de IA la marcas tú.</p>
        </div>
      )}
    </div>
  )
}
