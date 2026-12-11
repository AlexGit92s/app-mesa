import { useEffect, useState } from 'react'
import { NOMBRE_PROVEEDOR } from '@shared/proveedores'
import type { EstadoAcceso } from '@shared/types'
import { llamar } from '../api'

type Campo = { k: string; t: string; secreto?: boolean; tipo?: 'check' | 'num' | 'select' }

const GRUPOS: Record<string, Campo[]> = {
  general: [{ k: 'carpetaTrabajo', t: 'Carpeta de trabajo (aquí quedan las mesas y una carpeta por reel)' }, { k: 'proveedor', t: 'IA que escribe por defecto', tipo: 'select' }],
  claude: [{ k: 'anthropicApiKey', t: 'Clave de Anthropic', secreto: true }, { k: 'claudeModelo', t: 'Modelo de Claude' }],
  openai: [{ k: 'openaiApiKey', t: 'Clave de OpenAI', secreto: true }, { k: 'openaiModelo', t: 'Modelo de OpenAI' }],
  elevenlabs: [{ k: 'elevenlabsApiKey', t: 'Clave de ElevenLabs', secreto: true }, { k: 'elevenlabsVozId', t: 'Voice ID por defecto' }, { k: 'elevenlabsModelo', t: 'Modelo de voz' }],
  'elevenlabs-web': [{ k: 'elevenlabsWebUrl', t: 'Página de texto a voz de ElevenLabs' }],
  whisper: [{ k: 'whisperModelo', t: 'Modelo de Whisper (tiny, base, small, medium; más grande = más lento y más exacto)' }],
  remotion: [{ k: 'remotionCarpeta', t: 'Carpeta de tu proyecto Remotion (la que tiene package.json)' }],
  flow: [
    { k: 'flowUrl', t: 'Dirección de Flow' },
    { k: 'flowModoAutomatico', t: 'Modo automático (la app pulsa generar por ti; más riesgo de bloqueo)', tipo: 'check' },
    { k: 'flowPausaMinSeg', t: 'Pausa mínima entre escenas (s)', tipo: 'num' },
    { k: 'flowPausaMaxSeg', t: 'Pausa máxima entre escenas (s)', tipo: 'num' }
  ],
  facebook: [{ k: 'facebookPageId', t: 'ID de la página' }, { k: 'facebookPageToken', t: 'Token de página (larga duración)', secreto: true }],
  youtube: [{ k: 'youtubeClientId', t: 'Client ID de Google' }, { k: 'youtubeClientSecret', t: 'Client Secret', secreto: true }]
}

export function Accesos() {
  const [estado, setEstado] = useState<EstadoAcceso[]>([])
  const [ajustes, setAjustes] = useState<Record<string, unknown>>({})
  const [cambios, setCambios] = useState<Record<string, unknown>>({})
  const [msg, setMsg] = useState('')
  const [pregunta, setPregunta] = useState('')
  const [respuesta, setRespuesta] = useState('')
  const [prueba, setPrueba] = useState<Record<string, string>>({})
  const [mcp, setMcp] = useState<{ command: string; args: string[]; env: Record<string, string> } | null>(null)
  useEffect(() => { llamar<typeof mcp>('mcp:comando').then(setMcp).catch(() => {}) }, [])

  const probar = async (id: string) => {
    const cli = id === 'claude-cli' ? 'claude' : 'codex'
    setPrueba((p) => ({ ...p, [id]: 'Probando… (puede tardar un poco)' }))
    try { const r = await llamar<string>('accesos:probarCLI', cli); setPrueba((p) => ({ ...p, [id]: `Funciona. Respondió: ${r}` })) }
    catch (e) { setPrueba((p) => ({ ...p, [id]: (e as Error).message })) }
  }

  const q = (t: string) => (/[\s"]/.test(t) ? `"${t.replace(/"/g, '\\"')}"` : t)
  const envClaude = mcp ? Object.entries(mcp.env).map(([k, v]) => `-e ${k}=${v} `).join('') : ''
  const cmdClaude = mcp ? `claude mcp add --scope user ${envClaude}mesa-studio -- ${[mcp.command, ...mcp.args].map(q).join(' ')}` : ''
  const envCodex = mcp ? Object.entries(mcp.env).map(([k, v]) => `--env ${k}=${v} `).join('') : ''
  const cmdCodex = mcp ? `codex mcp add ${envCodex}mesa-studio -- ${[mcp.command, ...mcp.args].map(q).join(' ')}` : ''

  const cargar = async () => {
    setAjustes(await llamar('ajustes:leer'))
    setEstado(await llamar('accesos:estado'))
  }
  useEffect(() => { cargar().catch((e) => setMsg(e.message)) }, [])

  const guardar = async () => {
    try {
      await llamar('ajustes:guardar', cambios)
      setCambios({})
      setMsg('Guardado en tu computadora (las claves van cifradas).')
      await cargar()
    } catch (e) { setMsg((e as Error).message) }
  }

  const valor = (k: string) => (k in cambios ? cambios[k] : ajustes[k])
  const poner = (k: string, v: unknown) => setCambios((c) => ({ ...c, [k]: v }))

  const campo = (c: Campo) => (
    <div key={c.k}>
      <label>{c.t}</label>
      {c.tipo === 'check' ? (
        <input type="checkbox" style={{ width: 'auto' }} checked={Boolean(valor(c.k))} onChange={(e) => poner(c.k, e.target.checked)} />
      ) : c.tipo === 'select' ? (
        <select value={String(valor(c.k) ?? 'claude-cli')} onChange={(e) => poner(c.k, e.target.value)}>
          {Object.entries(NOMBRE_PROVEEDOR).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      ) : (
        <input
          type={c.secreto ? 'password' : c.tipo === 'num' ? 'number' : 'text'}
          placeholder={c.secreto ? String(ajustes[c.k] || 'sin poner') : ''}
          value={c.secreto ? String(cambios[c.k] ?? '') : String(valor(c.k) ?? '')}
          onChange={(e) => poner(c.k, c.tipo === 'num' ? Number(e.target.value) : e.target.value)}
        />
      )}
    </div>
  )

  const preguntarIA = async () => {
    setRespuesta('Pensando…')
    try { setRespuesta(await llamar('accesos:preguntar', pregunta)) } catch (e) { setRespuesta((e as Error).message) }
  }

  return (
    <div>
      <h2>Accesos</h2>
      <p className="suave">Todo se guarda solo en esta computadora. Nada de esto va al repositorio.</p>
      <div className="tarjeta">{GRUPOS.general.map(campo)}
        <div className="fila" style={{ marginTop: 8 }}>
          <button className="b" onClick={async () => { const c = await llamar<string | null>('carpeta:elegir'); if (c) poner('carpetaTrabajo', c) }}>Elegir carpeta</button>
        </div>
      </div>
      {estado.map((a) => (
        <div className="tarjeta" key={a.id}>
          <div className="fila"><b>{a.nombre}</b>
            <span className={a.listo ? 'ok' : a.opcional ? 'suave' : 'error'}>{a.listo ? 'listo' : a.opcional ? 'opcional' : 'falta'}</span>
          </div>
          <div className="suave">{a.para}</div>
          {!a.listo && <ol>{a.pasos.map((p, i) => <li key={i}>{p}</li>)}</ol>}
          {(a.id === 'claude-cli' || a.id === 'codex-cli') && (
            <div className="fila" style={{ marginTop: 8 }}>
              <button className="b" onClick={() => probar(a.id)}>Probar</button>
              {prueba[a.id] && <span className="suave">{prueba[a.id]}</span>}
            </div>
          )}
          {(GRUPOS[a.id] ?? []).map(campo)}
          {a.id === 'youtube' && (
            <button className="b" style={{ marginTop: 8 }} onClick={async () => {
              try { await guardar(); await llamar('redes:conectarYouTube'); setMsg('YouTube conectado.'); cargar() } catch (e) { setMsg((e as Error).message) }
            }}>Conectar YouTube</button>
          )}
        </div>
      ))}
      <div className="fila"><button className="b p" onClick={guardar} disabled={!Object.keys(cambios).length}>Guardar</button></div>
      {msg && <div className="estado">{msg}</div>}

      <h3>Que tu IA maneje la app</h3>
      <div className="tarjeta">
        <p className="suave">Conecta Claude Code o Codex a Mesa Studio y podrán crear reels, escribir y ajustar guiones, generar la voz, llenar escenas en Flow, revisar reglas y preparar subidas. Lo que necesita tus claves o tu sesión se hace aquí en la app, así que déjala abierta. Subir siempre lo confirmas tú.</p>
        <p className="suave">Corre una vez en una terminal el comando de la IA que uses:</p>
        <label>Claude Code</label>
        <div className="fila"><pre style={{ flex: 1, margin: 0 }}>{cmdClaude}</pre><button className="b" onClick={() => navigator.clipboard.writeText(cmdClaude)}>Copiar</button></div>
        <label>Codex</label>
        <div className="fila"><pre style={{ flex: 1, margin: 0 }}>{cmdCodex}</pre><button className="b" onClick={() => navigator.clipboard.writeText(cmdCodex)}>Copiar</button></div>
        <p className="suave">Cada reel exportado trae su propio .mcp.json, así que Claude Code abierto en la carpeta del reel ya las encuentra.</p>
      </div>

      <h3>¿No sabes cómo conseguir algo?</h3>
      <div className="tarjeta">
        <p className="suave">Pregúntale a la IA que elegiste. Nunca le pegues claves aquí: van en los campos de arriba.</p>
        <textarea value={pregunta} onChange={(e) => setPregunta(e.target.value)} placeholder="Ej.: ¿cómo saco el token de mi página de Facebook?" />
        <div className="fila" style={{ marginTop: 8 }}><button className="b" onClick={preguntarIA} disabled={!pregunta.trim()}>Preguntar</button></div>
        {respuesta && <pre>{respuesta}</pre>}
      </div>
    </div>
  )
}
