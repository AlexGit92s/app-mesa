import { useEffect, useState } from 'react'
import type { Reel, ResultadoRegla } from '@shared/types'
import { llamar } from '../api'
import type { ReelAbierto } from '../App'

export interface Borrador { token: string; red: string; video: string; texto: string; titulo: string; modo: string; reglas: ResultadoRegla[]; bloqueado: boolean }

export function Publicar({ abierto, setAbierto, externo, limpiarExterno }: { abierto: ReelAbierto | null; setAbierto: (r: ReelAbierto) => void; externo?: Borrador | null; limpiarExterno?: () => void }) {
  const [reglas, setReglas] = useState<ResultadoRegla[]>([])
  const [video, setVideo] = useState('')
  const [borrador, setBorrador] = useState<Borrador | null>(null)
  const [msg, setMsg] = useState('')
  const [subiendo, setSubiendo] = useState(false)
  const [desdeIA, setDesdeIA] = useState(false)

  // Una IA (Claude Code o Codex) preparó la subida por MCP: se muestra aquí y la confirmas tú.
  useEffect(() => {
    if (externo) { setBorrador(externo); setVideo(externo.video); setDesdeIA(true); limpiarExterno?.() }
  }, [externo])

  const revisar = async () => { if (abierto) setReglas(await llamar('reels:revisar', abierto.ruta)) }
  useEffect(() => {
    revisar().catch((e) => setMsg(e.message))
    if (abierto) llamar<string | null>('video:buscar', abierto.ruta).then((v) => v && setVideo(v)).catch(() => {})
  }, [abierto?.ruta, abierto?.reel.etiquetaIAConfirmada])

  if (!abierto) return <div><h2>Revisar y subir</h2><p className="suave">Abre un reel primero.</p></div>

  const confirmarEtiqueta = async (v: boolean) => {
    const reel = await llamar<Reel>('reels:guardar', abierto.ruta, { etiquetaIAConfirmada: v })
    setAbierto({ ...abierto, reel })
  }

  const preparar = async (red: 'facebook' | 'youtube') => {
    setMsg('')
    try { setBorrador(await llamar('redes:preparar', red, abierto.ruta, video)) } catch (e) { setMsg((e as Error).message) }
  }

  const confirmar = async () => {
    if (!borrador) return
    setSubiendo(true)
    try { setMsg(await llamar('redes:confirmar', borrador.token, abierto.ruta)); setBorrador(null); setDesdeIA(false) }
    catch (e) { setMsg((e as Error).message) } finally { setSubiendo(false) }
  }

  return (
    <div>
      <h2>Revisar y subir</h2>
      <div className="tarjeta">
        <h3 style={{ marginTop: 0 }}>Chequeo de reglas</h3>
        <ul className="reglas">{reglas.map((r) => <li key={r.id} className={r.nivel}>{r.nivel === 'ok' ? '✓' : r.nivel === 'error' ? '✗' : '!'} {r.mensaje}</li>)}</ul>
        <label style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <input type="checkbox" style={{ width: 'auto' }} checked={abierto.reel.etiquetaIAConfirmada} onChange={(e) => confirmarEtiqueta(e.target.checked)} />
          Activaré la etiqueta de contenido hecho con IA al publicar
        </label>
        <button className="b" onClick={revisar}>Revisar de nuevo</button>
      </div>
      <div className="tarjeta">
        <h3 style={{ marginTop: 0 }}>Video final</h3>
        <div className="fila">
          <input style={{ flex: 1 }} value={video} onChange={(e) => setVideo(e.target.value)} placeholder="Ruta del MP4 que renderizó Remotion" />
          <button className="b" onClick={async () => { const v = await llamar<string | null>('archivo:elegir', 'video'); if (v) setVideo(v) }}>Elegir</button>
        </div>
        <div className="fila" style={{ marginTop: 10 }}>
          <button className="b" disabled={!video} onClick={() => preparar('facebook')}>Preparar para Facebook</button>
          <button className="b" disabled={!video} onClick={() => preparar('youtube')}>Preparar para YouTube</button>
        </div>
        <p className="suave">Nada se sube sin que confirmes. Facebook queda como borrador y YouTube como privado.</p>
      </div>
      {msg && <div className="estado">{msg}</div>}
      {borrador && (
        <div className="modal"><div className="caja">
          <h2>¿Subir a {borrador.red === 'facebook' ? 'Facebook' : 'YouTube'}?</h2>
          {desdeIA && <p className="aviso">Tu IA preparó esta subida. Revisa todo: solo se sube si tú das clic en "Sí, subir".</p>}
          <p><b>Cómo queda:</b> {borrador.modo}</p>
          <p><b>Video:</b> {borrador.video}</p>
          <p><b>Texto:</b></p><pre>{borrador.texto}</pre>
          <ul className="reglas">{borrador.reglas.filter((r) => r.nivel !== 'ok').map((r) => <li key={r.id} className={r.nivel}>{r.mensaje}</li>)}</ul>
          {borrador.bloqueado && <p className="error">Hay errores en el chequeo. Corrígelos antes de subir.</p>}
          <div className="fila">
            <button className="b p" disabled={borrador.bloqueado || subiendo} onClick={confirmar}>{subiendo ? 'Subiendo…' : 'Sí, subir'}</button>
            <button className="b" onClick={() => { setBorrador(null); setDesdeIA(false) }}>Cancelar</button>
          </div>
        </div></div>
      )}
    </div>
  )
}
