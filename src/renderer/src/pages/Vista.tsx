import { Player } from '@remotion/player'
import { useEffect, useState } from 'react'
import type { PropsVista } from '@shared/vista'
import { llamar } from '../api'
import type { ReelAbierto } from '../App'
import { ComposicionReel } from '../vista/ComposicionReel'

interface Resumen { segundos: number; escenas: number; escenasSinImagen: number[]; voz: boolean; tiemposReales: boolean; musica: boolean }

export function Vista({ abierto, vez }: { abierto: ReelAbierto | null; vez?: number }) {
  const [datos, setDatos] = useState<{ props: PropsVista; resumen: Resumen } | null>(null)
  const [msg, setMsg] = useState('')
  const [error, setError] = useState('')
  const [remotion, setRemotion] = useState('')

  const cargar = () => {
    if (!abierto) return
    setError('')
    llamar<{ props: PropsVista; resumen: Resumen }>('vista:datos', abierto.ruta).then(setDatos).catch((e) => setError(e.message))
  }
  useEffect(cargar, [abierto?.ruta, vez])
  useEffect(() => { llamar<Record<string, unknown>>('ajustes:leer').then((a) => setRemotion(String(a.remotionCarpeta ?? ''))).catch(() => {}) }, [])

  if (!abierto) return <p className="suave">Abre un reel para ver cómo quedaría.</p>
  const r = datos?.resumen

  return (
    <div>
      <div className="fila" style={{ marginBottom: 8 }}>
        <h2 style={{ margin: 0, flex: 1 }}>Vista previa</h2>
        <button className="b" onClick={cargar}>Actualizar</button>
      </div>
      {error && <div className="estado error">{error}</div>}
      {datos && (
        <div className="vista">
          <div className="vista-player">
            <Player
              component={ComposicionReel}
              inputProps={datos.props}
              durationInFrames={Math.max(1, datos.props.duracionFrames)}
              fps={30}
              compositionWidth={1080}
              compositionHeight={1920}
              controls
              style={{ width: 360, height: 640, borderRadius: 8, overflow: 'hidden' }}
            />
          </div>
          <div>
            <div className="tarjeta">
              <b>{abierto.reel.guion?.titulo}</b>
              <div className="suave" style={{ marginTop: 6 }}>{r!.segundos} s · {r!.escenas} escenas</div>
              <ul>
                <li className={r!.escenasSinImagen.length ? 'aviso' : 'ok'}>
                  {r!.escenasSinImagen.length === 0 ? 'Todas las escenas tienen imagen' : r!.escenasSinImagen.length === 1 ? `Falta la imagen de la escena ${r!.escenasSinImagen[0]}` : `Faltan las imágenes de las escenas ${r!.escenasSinImagen.join(', ')}`}
                </li>
                <li className={r!.voz ? 'ok' : 'aviso'}>{r!.voz ? 'Voz lista' : 'Falta la voz (paso Voz)'}</li>
                <li className={r!.tiemposReales ? 'ok' : 'aviso'}>{r!.tiemposReales ? 'Cortes anclados a la voz real' : 'Cortes con tiempos estimados (faltan los tiempos de la voz)'}</li>
                <li className="suave">{r!.musica ? 'Con música (music.mp3)' : 'Sin música: pon music.mp3 en la carpeta del reel si quieres'}</li>
              </ul>
              <p className="suave">Esta vista usa una composición básica. Los destellos son los [GOLPE] y los cortes a negro son los [SALTO].</p>
            </div>
            <div className="tarjeta">
              <h3 style={{ marginTop: 0 }}>Tu proyecto Remotion</h3>
              {remotion ? (<>
                <p className="suave">Copia la voz, las imágenes y los tiempos a public/mesa/{abierto.reel.id}/ de tu proyecto, sin tocar tus componentes. Ahí lo armas con tu kit.</p>
                <div className="fila">
                  <button className="b" onClick={() => llamar<{ destino: string; copiados: string[] }>('vista:llevarRemotion', abierto.ruta).then((x) => setMsg(`Copiado a ${x.destino}: ${x.copiados.join(', ')}`)).catch((e) => setMsg(e.message))}>Llevar a mi proyecto Remotion</button>
                  <button className="b" onClick={() => llamar('vista:abrirStudio').then(() => setMsg('Abriendo Remotion Studio de tu proyecto…')).catch((e) => setMsg(e.message))}>Abrir Remotion Studio</button>
                </div>
              </>) : <p className="suave">Si ya tienes un proyecto Remotion con tu kit, pon su carpeta en Accesos y podrás llevar el reel ahí.</p>}
              <p className="suave">También puedes abrir Claude Code en la carpeta del reel: la skill motor arma el video con tu kit.</p>
              <button className="b" onClick={() => llamar('carpeta:abrir', abierto.ruta)}>Abrir carpeta del reel</button>
            </div>
            {msg && <div className="estado">{msg}</div>}
          </div>
        </div>
      )}
    </div>
  )
}
