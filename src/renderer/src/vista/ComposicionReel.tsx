import { AbsoluteFill, Html5Audio, Img, Sequence, interpolate, useCurrentFrame } from 'remotion'
import type { EscenaVista, PropsVista } from '@shared/vista'

/**
 * Composición básica incluida en Mesa Studio para ver cómo quedaría el reel.
 * No es tu kit: tu kit vive en tu proyecto Remotion (Accesos > Tu proyecto Remotion).
 */
const ESCALA: Record<string, [number, number]> = {
  'push-in': [1.0, 1.12], 'push-out': [1.12, 1.0], 'crash-in': [1.0, 1.25], static: [1.04, 1.04], handheld: [1.06, 1.08]
}

function Escena({ e, golpes }: { e: EscenaVista; golpes: PropsVista['golpes'] }) {
  const f = useCurrentFrame()
  const dur = Math.max(1, e.hasta - e.desde)
  const [a, b] = ESCALA[e.movimiento] ?? [1.02, 1.1]
  let escala = interpolate(f, [0, dur], [a, b], { extrapolateRight: 'clamp' })
  const paneo = e.movimiento === 'pan-left' ? interpolate(f, [0, dur], [3, -3]) : e.movimiento === 'pan-right' ? interpolate(f, [0, dur], [-3, 3]) : 0
  if (e.movimiento === 'handheld') escala += Math.sin(f / 7) * 0.004
  // [GOLPE]: un empujón de zoom de 6 cuadros.
  for (const g of golpes) {
    const rel = e.desde + f - g.frame
    if (g.tipo === 'golpe' && rel >= 0 && rel < 6) escala += interpolate(rel, [0, 2, 6], [0, 0.06, 0])
  }
  const entrada = ['fade', 'dip', 'blur'].includes(e.transicion) ? interpolate(f, [0, 8], [0, 1], { extrapolateRight: 'clamp' }) : 1
  return (
    <AbsoluteFill style={{ backgroundColor: '#000', opacity: entrada }}>
      {e.src ? (
        <Img src={e.src} style={{ width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${escala}) translateX(${paneo}%)` }} />
      ) : (
        <AbsoluteFill style={{ background: '#1a1f26', alignItems: 'center', justifyContent: 'center', padding: 80, textAlign: 'center' }}>
          <div style={{ color: '#f2c14e', fontSize: 64, fontWeight: 800 }}>Escena {String(e.numero).padStart(2, '0')}</div>
          <div style={{ color: '#9aa6b4', fontSize: 40, marginTop: 24 }}>Falta la imagen</div>
          <div style={{ color: '#e8ecf1', fontSize: 42, marginTop: 40 }}>"{e.ancla}"</div>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  )
}

function Destellos({ golpes }: { golpes: PropsVista['golpes'] }) {
  const f = useCurrentFrame()
  let blanco = 0
  let negro = 0
  for (const g of golpes) {
    const rel = f - g.frame
    if (g.tipo === 'golpe' && rel >= 0 && rel < 5) blanco = Math.max(blanco, interpolate(rel, [0, 1, 5], [0, 0.85, 0]))
    // [SALTO]: corte a negro de 8 cuadros.
    if (g.tipo === 'salto' && rel >= -4 && rel < 8) negro = Math.max(negro, interpolate(rel, [-4, 0, 4, 8], [0, 1, 1, 0]))
  }
  return (
    <>
      <AbsoluteFill style={{ backgroundColor: '#fff', opacity: blanco, pointerEvents: 'none' }} />
      <AbsoluteFill style={{ backgroundColor: '#000', opacity: negro, pointerEvents: 'none' }} />
    </>
  )
}

function Subtitulos({ subtitulos }: { subtitulos: PropsVista['subtitulos'] }) {
  const f = useCurrentFrame()
  const s = subtitulos.find((x) => f >= x.desde && f < x.hasta)
  if (!s) return null
  return (
    <AbsoluteFill style={{ justifyContent: 'flex-end', alignItems: 'center', paddingBottom: 420 }}>
      <div style={{ color: '#fff', fontSize: 78, fontWeight: 900, textTransform: 'uppercase', textAlign: 'center', padding: '0 70px', textShadow: '0 6px 18px #000, 0 0 4px #000', WebkitTextStroke: '3px #000' }}>
        {s.texto}
      </div>
    </AbsoluteFill>
  )
}

export function ComposicionReel(p: PropsVista) {
  return (
    <AbsoluteFill style={{ backgroundColor: '#000', fontFamily: 'system-ui, sans-serif' }}>
      {p.escenas.map((e) => (
        <Sequence key={`${e.numero}-${e.desde}`} from={e.desde} durationInFrames={e.hasta - e.desde} layout="none">
          <Escena e={e} golpes={p.golpes} />
        </Sequence>
      ))}
      <Destellos golpes={p.golpes} />
      <Subtitulos subtitulos={p.subtitulos} />
      {p.gancho.lineas.length > 0 && (
        <Sequence from={0} durationInFrames={Math.max(1, p.gancho.hasta)} layout="none">
          <AbsoluteFill style={{ justifyContent: 'flex-start', alignItems: 'center', paddingTop: 260 }}>
            {p.gancho.lineas.map((l, i) => (
              <div key={i} style={{ background: i % 2 ? '#fff' : '#f2c14e', color: '#111', fontSize: 72, fontWeight: 900, padding: '6px 26px', marginBottom: 14, textTransform: 'uppercase' }}>{l}</div>
            ))}
          </AbsoluteFill>
        </Sequence>
      )}
      <Sequence from={p.final.desde} layout="none">
        <AbsoluteFill style={{ backgroundColor: '#000c', alignItems: 'center', justifyContent: 'center', padding: 90, textAlign: 'center' }}>
          <div style={{ color: '#fff', fontSize: 70, fontWeight: 800 }}>{p.final.pregunta}</div>
          <div style={{ color: '#f2c14e', fontSize: 44, marginTop: 40 }}>{p.pagina}</div>
        </AbsoluteFill>
      </Sequence>
      {p.voz && <Html5Audio src={p.voz} />}
      {p.musica && <Html5Audio src={p.musica} volume={0.22} loop />}
    </AbsoluteFill>
  )
}
