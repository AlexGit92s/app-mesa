import { z } from 'zod'

/** Proveedor de IA que escribe en la Mesa. */
/**
 * Quién escribe los guiones.
 * - claude-cli / codex-cli: Claude Code o Codex instalados en tu compu, con tu suscripción (Pro/Max o ChatGPT). Sin clave de API.
 * - claude / openai: por API, con clave.
 */
export const ProveedorIA = z.enum(['claude-cli', 'codex-cli', 'claude', 'openai'])
export type ProveedorIA = z.infer<typeof ProveedorIA>

export { NOMBRE_PROVEEDOR } from './proveedores'

/** Un componente del kit de gráficos de Remotion. La lista es dinámica: el CLI crea componentes nuevos por reel. */
export const ComponenteKit = z.object({
  nombre: z.string(),
  descripcion: z.string().default(''),
  campos: z.array(z.string()).default([])
})
export type ComponenteKit = z.infer<typeof ComponenteKit>

/** Una mesa = el espacio de contenido de una página. */
export const Mesa = z.object({
  id: z.string(),
  nombre: z.string(),
  pagina: z.string().default(''),
  idioma: z.string().default('es'),
  /** Tu prompt maestro o guía de estilo. Se guarda solo en tu computadora. */
  estilo: z.string().default(''),
  /** Reglas propias que se suman al chequeo general. */
  reglasExtra: z.array(z.string()).default([]),
  kit: z.array(ComponenteKit).default([]),
  vozId: z.string().default(''),
  duracionObjetivoSeg: z.number().default(90)
})
export type Mesa = z.infer<typeof Mesa>

export const MarcaEdicion = z.enum(['golpe', 'salto', 'ninguna'])

export const LineaGuion = z.object({
  hablante: z.string().describe('NARRADOR o el nombre del personaje en mayúsculas'),
  emocion: z.string().describe('Etiqueta de audio para ElevenLabs v3, por ejemplo dramatic, sad, serious'),
  texto: z.string(),
  marca: MarcaEdicion.describe('golpe = momento fuerte con sonido; salto = salto de tiempo; ninguna')
})
export type LineaGuion = z.infer<typeof LineaGuion>

export const Personaje = z.object({
  nombre: z.string(),
  descripcionVisual: z.string().describe('Descripción física en inglés para el avatar de Flow')
})

export const Escena = z.object({
  numero: z.number().int(),
  ancla: z.string().describe('Primeras palabras exactas de la frase del guion que cubre esta imagen'),
  promptImagen: z.string().describe('Prompt en inglés para Google Flow, vertical 9:16, sin texto legible'),
  movimiento: z.string().describe('static, push-in, push-out, pan-left, pan-right, crash-in, handheld'),
  transicion: z.string().describe('cut, fade, flash, whip, zoom, blur, dip'),
  kit: z.string().describe('Nombre de un componente del kit, o cadena vacía si no lleva gráfico')
})
export type Escena = z.infer<typeof Escena>

/** Lo que la IA devuelve al escribir un reel. Todos los campos son obligatorios para que sirva el modo estricto de OpenAI. */
export const GuionReel = z.object({
  titulo: z.string(),
  gancho: z.object({ lineas: z.array(z.string()).describe('1 a 3 líneas cortas en mayúsculas para el cuadro 0') }),
  publicacion: z.object({ texto: z.string(), hashtags: z.array(z.string()) }),
  portada: z.object({ arriba: z.string(), abajo: z.string() }),
  guion: z.array(LineaGuion),
  personajes: z.array(Personaje),
  escenas: z.array(Escena),
  musica: z.object({ prompt: z.string().describe('Prompt en inglés para música instrumental') }),
  preguntaFinal: z.string()
})
export type GuionReel = z.infer<typeof GuionReel>

/** Un recurso del reel (imagen, clip, música) con su licencia, para el chequeo de reglas. */
export const Recurso = z.object({
  archivo: z.string(),
  tipo: z.enum(['imagen', 'video', 'musica', 'sfx', 'voz']),
  origen: z.enum(['generado-ia', 'propio', 'banco-libre', 'licenciado', 'desconocido']),
  licencia: z.string().default(''),
  atribucion: z.string().default('')
})
export type Recurso = z.infer<typeof Recurso>

/** El archivo reel.json que vive en la carpeta de cada reel. */
export const Reel = z.object({
  version: z.literal(1),
  id: z.string(),
  mesaId: z.string(),
  creado: z.string(),
  /** Quién escribió el guion: un proveedor de la app o "agente" si lo escribió una IA desde afuera (MCP). */
  proveedor: z.string(),
  idea: z.string(),
  guion: GuionReel.nullable(),
  recursos: z.array(Recurso).default([]),
  vozSegundos: z.number().nullable().default(null),
  usaIA: z.object({ imagenes: z.boolean(), voz: z.boolean() }).default({ imagenes: true, voz: true }),
  etiquetaIAConfirmada: z.boolean().default(false)
})
export type Reel = z.infer<typeof Reel>

/** Claves y ajustes. Viven cifrados en tu computadora, nunca en el repo. */
export interface Ajustes {
  carpetaTrabajo: string
  proveedor: ProveedorIA
  anthropicApiKey: string
  claudeModelo: string
  openaiApiKey: string
  openaiModelo: string
  elevenlabsApiKey: string
  elevenlabsVozId: string
  elevenlabsModelo: string
  /** Página de texto a voz de ElevenLabs para la ventana web (tu suscripción, sin API). */
  elevenlabsWebUrl: string
  /** Modelo de Whisper local para sacar tiempos cuando no hay clave de ElevenLabs. */
  whisperModelo: string
  /** Carpeta de tu proyecto Remotion con tu kit, si quieres usarlo para la vista y el render. */
  remotionCarpeta: string
  flowUrl: string
  flowModoAutomatico: boolean
  flowPausaMinSeg: number
  flowPausaMaxSeg: number
  facebookPageId: string
  facebookPageToken: string
  youtubeClientId: string
  youtubeClientSecret: string
  youtubeRefreshToken: string
}

export const AJUSTES_POR_DEFECTO: Ajustes = {
  carpetaTrabajo: '',
  proveedor: 'claude-cli',
  anthropicApiKey: '',
  claudeModelo: 'claude-opus-5-5',
  openaiApiKey: '',
  openaiModelo: 'gpt-5',
  elevenlabsApiKey: '',
  elevenlabsVozId: '',
  elevenlabsModelo: 'eleven_v3',
  elevenlabsWebUrl: 'https://elevenlabs.io/app/speech-synthesis/text-to-speech',
  whisperModelo: 'small',
  remotionCarpeta: '',
  flowUrl: 'https://labs.google/fx/tools/flow',
  flowModoAutomatico: false,
  flowPausaMinSeg: 25,
  flowPausaMaxSeg: 60,
  facebookPageId: '',
  facebookPageToken: '',
  youtubeClientId: '',
  youtubeClientSecret: '',
  youtubeRefreshToken: ''
}

/** Campos que son secretos: nunca se mandan completos a la ventana. */
export const CAMPOS_SECRETOS: (keyof Ajustes)[] = [
  'anthropicApiKey', 'openaiApiKey', 'elevenlabsApiKey', 'facebookPageToken', 'youtubeClientSecret', 'youtubeRefreshToken'
]

export interface EstadoAcceso {
  id: string
  nombre: string
  listo: boolean
  opcional: boolean
  para: string
  pasos: string[]
}

export interface ResultadoRegla {
  id: string
  nivel: 'error' | 'aviso' | 'ok'
  mensaje: string
}
