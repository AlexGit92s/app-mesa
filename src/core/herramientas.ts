import { z } from 'zod'
import { revisarReel } from '@shared/reglas'
import { GuionReel, Mesa, NOMBRE_PROVEEDOR, ProveedorIA, Recurso } from '@shared/types'
import {
  carpetaPorDefecto, exportarParaConsola, guardarMesas, guardarReel, importarKitDesdeRemotion, leerMesas, leerReel, leerReglas,
  listarReels, nuevoReel, rutaDeReel
} from './espacio'
import { leerPuente, llamarApp } from './puente'
import { archivosDelReel, vistaDelReel } from './vista'

/**
 * Herramientas de Mesa Studio para cualquier IA (Claude Code, Codex u otra con MCP) y para la línea de comandos.
 * - Lo que solo toca archivos de la carpeta de trabajo corre aquí mismo.
 * - Lo que necesita tus claves, tu sesión de Flow o tu confirmación se pide a la app abierta por el puente local.
 * - No existe herramienta para publicar ni para marcar la etiqueta de IA: eso lo confirma el usuario en la app.
 */
export interface Herramienta {
  nombre: string
  titulo: string
  descripcion: string
  entrada: z.ZodRawShape
  soloLectura?: boolean
  correr: (args: Record<string, unknown>) => Promise<unknown>
}

const carpeta = () => carpetaPorDefecto()

function mesaPorId(id: string): Mesa {
  const m = leerMesas(carpeta()).find((x) => x.id === id)
  if (!m) throw new Error(`No encuentro la mesa "${id}". Usa listar_mesas para ver los ids.`)
  return m
}

function reelEn(ruta: unknown) {
  const r = rutaDeReel(carpeta(), String(ruta))
  return { ruta: r, reel: leerReel(r) }
}


const proveedorOpcional = ProveedorIA.optional().describe(`Quién escribe. Si no lo pones, se usa el de Accesos. Opciones: ${Object.entries(NOMBRE_PROVEEDOR).map(([k, v]) => `${k} = ${v}`).join('; ')}`)
const ruta = z.string().describe('Carpeta del reel (la devuelve crear_reel o listar_reels).')

export const HERRAMIENTAS: Herramienta[] = [
  {
    nombre: 'estado_app',
    titulo: 'Estado de Mesa Studio',
    descripcion: 'Dice dónde está la carpeta de trabajo, si la app está abierta y qué accesos faltan. Úsala primero.',
    entrada: {},
    soloLectura: true,
    correr: async () => {
      const abierta = Boolean(leerPuente())
      const accesos = abierta ? await llamarApp('accesos', {}).catch(() => null) : null
      return {
        carpetaTrabajo: carpeta(),
        appAbierta: abierta,
        nota: abierta ? undefined : 'La app está cerrada: puedes trabajar guiones, mesas, reglas y exportar. Voz, Flow, IA de la app y subidas necesitan la app abierta.',
        accesos
      }
    }
  },
  {
    nombre: 'listar_mesas',
    titulo: 'Listar mesas',
    descripcion: 'Lista las mesas (una por página de Facebook) con su estilo, reglas propias y kit de componentes.',
    entrada: {},
    soloLectura: true,
    correr: async () => leerMesas(carpeta())
  },
  {
    nombre: 'guardar_mesa',
    titulo: 'Crear o actualizar una mesa',
    descripcion: 'Crea una mesa nueva (sin id) o reemplaza la que tenga ese id. Pide permiso al usuario antes de cambiar el estilo o las reglas de una mesa existente.',
    entrada: { mesa: Mesa.extend({ id: z.string().optional() }) },
    correr: async ({ mesa }) => {
      const m = mesa as Omit<Mesa, 'id'> & { id?: string }
      const lista = leerMesas(carpeta())
      const id = m.id || `mesa-${Date.now().toString(36)}`
      const nueva = Mesa.parse({ ...m, id })
      const i = lista.findIndex((x) => x.id === id)
      if (i >= 0) lista[i] = nueva
      else lista.push(nueva)
      guardarMesas(carpeta(), lista)
      return nueva
    }
  },
  {
    nombre: 'importar_kit',
    titulo: 'Actualizar el kit desde Remotion',
    descripcion: 'Lee los componentes exportados de un proyecto Remotion y los pone como kit de la mesa. El kit cambia cuando se crean componentes nuevos.',
    entrada: { mesaId: z.string(), carpetaRemotion: z.string() },
    correr: async ({ mesaId, carpetaRemotion }) => {
      const lista = leerMesas(carpeta())
      const m = lista.find((x) => x.id === mesaId)
      if (!m) throw new Error('No encuentro esa mesa.')
      const nuevos = importarKitDesdeRemotion(String(carpetaRemotion))
      const nombres = new Set(m.kit.map((k) => k.nombre))
      m.kit = [...m.kit, ...nuevos.filter((k) => !nombres.has(k.nombre))]
      guardarMesas(carpeta(), lista)
      return { agregados: nuevos.filter((k) => !nombres.has(k.nombre)).map((k) => k.nombre), total: m.kit.length }
    }
  },
  {
    nombre: 'listar_reels',
    titulo: 'Listar reels de una mesa',
    descripcion: 'Lista los reels de una mesa, del más nuevo al más viejo, con su carpeta.',
    entrada: { mesaId: z.string() },
    soloLectura: true,
    correr: async ({ mesaId }) =>
      listarReels(carpeta(), mesaPorId(String(mesaId))).map(({ ruta, reel }) => ({ ruta, id: reel.id, titulo: reel.guion?.titulo ?? null, idea: reel.idea, creado: reel.creado }))
  },
  {
    nombre: 'crear_reel',
    titulo: 'Crear un reel (caso)',
    descripcion: 'Crea la carpeta de un reel nuevo en la mesa, con la idea o el caso. Después escribe el guion con guardar_guion o escribir_guion_con_ia.',
    entrada: { mesaId: z.string(), idea: z.string().describe('La idea o el caso, en pocas líneas.') },
    correr: async ({ mesaId, idea }) => {
      const { reel, ruta } = nuevoReel(carpeta(), mesaPorId(String(mesaId)), String(idea), 'agente')
      return { ruta, id: reel.id }
    }
  },
  {
    nombre: 'leer_reel',
    titulo: 'Leer un reel',
    descripcion: 'Devuelve el reel.json (idea, guion, recursos) y qué archivos ya existen: voz, words.json, imágenes, video.',
    entrada: { ruta },
    soloLectura: true,
    correr: async (a) => {
      const { ruta: r, reel } = reelEn(a.ruta)
      return { ruta: r, reel, archivos: archivosDelReel(r), mesa: mesaPorId(reel.mesaId).nombre }
    }
  },
  {
    nombre: 'guardar_guion',
    titulo: 'Guardar el guion de un reel',
    descripcion: 'Guarda un guion completo escrito por ti (gancho, publicación, portada, líneas con emoción y marca golpe/salto, personajes, escenas con ancla y prompt, música, pregunta final). Se valida, se guarda y se regeneran script.md, flow-prompts.md y timeline.json. Antes lee la mesa (listar_mesas) para seguir su estilo y reglas.',
    entrada: { ruta, guion: GuionReel },
    correr: async (a) => {
      const { ruta: r, reel } = reelEn(a.ruta)
      reel.guion = GuionReel.parse(a.guion)
      reel.proveedor = 'agente'
      guardarReel(r, reel)
      return { guardado: true, archivos: exportarParaConsola(r, reel, mesaPorId(reel.mesaId)) }
    }
  },
  {
    nombre: 'escribir_guion_con_ia',
    titulo: 'Escribir el guion con la IA de la app',
    descripcion: 'Pide a la app que escriba el guion de la idea del reel con el proveedor elegido (Claude Code o Codex con tu suscripción, o por API). Necesita la app abierta.',
    entrada: { ruta, proveedor: proveedorOpcional },
    correr: async (a) => llamarApp('escribir_guion_con_ia', { ruta: reelEn(a.ruta).ruta, proveedor: a.proveedor })
  },
  {
    nombre: 'ajustar_guion_con_ia',
    titulo: 'Ajustar el guion con la IA de la app',
    descripcion: 'Pide a la app un cambio sobre el guion actual (ej.: "gancho más corto"). Necesita la app abierta.',
    entrada: { ruta, instruccion: z.string(), proveedor: proveedorOpcional },
    correr: async (a) => llamarApp('ajustar_guion_con_ia', { ruta: reelEn(a.ruta).ruta, instruccion: a.instruccion, proveedor: a.proveedor })
  },
  {
    nombre: 'generar_voz',
    titulo: 'Generar la voz con ElevenLabs',
    descripcion: 'Genera voice.mp3 y words.json (tiempo de cada palabra) desde el guion. Gasta créditos de ElevenLabs del usuario: confirma con él antes si no lo pidió. Necesita la app abierta.',
    entrada: { ruta },
    correr: async (a) => llamarApp('generar_voz', { ruta: reelEn(a.ruta).ruta })
  },
  {
    nombre: 'tiempos_desde_audio',
    titulo: 'Sacar tiempos de un audio',
    descripcion: 'Crea words.json (tiempo de cada palabra) desde un audio hecho fuera de la app, por ejemplo la voz bajada de la web de ElevenLabs. Usa la API de ElevenLabs si hay clave; si no, Whisper instalado en la compu; si tampoco, estima y avisa. Si no pasas archivo, usa voice.mp3 del reel. Necesita la app abierta.',
    entrada: { ruta, archivo: z.string().optional().describe('Ruta del audio (mp3, wav, m4a). Por defecto voice.mp3 del reel.') },
    correr: async (a) => llamarApp('tiempos_desde_audio', { ruta: reelEn(a.ruta).ruta, archivo: a.archivo })
  },
  {
    nombre: 'elevenlabs_web_llenar',
    titulo: 'Pegar el guion en la ventana de ElevenLabs',
    descripcion: 'Abre la ventana de ElevenLabs dentro de la app (con la sesión web del usuario, sin API) y pega el guion con sus etiquetas de emoción. El usuario elige la voz, genera y descarga; la descarga se guarda como voice.mp3 del reel y luego se sacan los tiempos solos. No genera ni gasta nada por sí misma. Necesita la app abierta.',
    entrada: { ruta },
    correr: async (a) => llamarApp('elevenlabs_web_llenar', { ruta: reelEn(a.ruta).ruta })
  },
  {
    nombre: 'prompts_flow',
    titulo: 'Prompts de imágenes para Flow',
    descripcion: 'Devuelve los avatares y las escenas con su prompt de imagen, en orden.',
    entrada: { ruta },
    soloLectura: true,
    correr: async (a) => {
      const { reel } = reelEn(a.ruta)
      if (!reel.guion) throw new Error('Este reel no tiene guion.')
      return { personajes: reel.guion.personajes, escenas: reel.guion.escenas.map((e) => ({ numero: e.numero, ancla: e.ancla, prompt: e.promptImagen })) }
    }
  },
  {
    nombre: 'flow_llenar_escena',
    titulo: 'Llenar una escena en Flow',
    descripcion: 'Abre Flow en la app con la sesión del usuario y escribe el prompt de esa escena. El usuario da clic en generar; la descarga cae en images/ con el número de la escena. Necesita la app abierta.',
    entrada: { ruta, escena: z.number().int().positive() },
    correr: async (a) => llamarApp('flow_llenar_escena', { ruta: reelEn(a.ruta).ruta, escena: a.escena })
  },
  {
    nombre: 'agregar_recurso',
    titulo: 'Anotar un recurso y su licencia',
    descripcion: 'Anota música, clips, imágenes o efectos con su origen y licencia para el chequeo de reglas. Si no sabes la licencia, pon origen "desconocido" y avisa al usuario.',
    entrada: { ruta, recurso: Recurso },
    correr: async (a) => {
      const { ruta: r, reel } = reelEn(a.ruta)
      const rec = Recurso.parse(a.recurso)
      reel.recursos = [...reel.recursos.filter((x) => x.archivo !== rec.archivo), rec]
      guardarReel(r, reel)
      return reel.recursos
    }
  },
  {
    nombre: 'revisar_reglas',
    titulo: 'Chequeo de reglas',
    descripcion: 'Corre el chequeo antes de subir: etiqueta de IA, licencias, duración, gancho, hashtags, cebo de interacción, datos personales y reglas propias de la mesa.',
    entrada: { ruta },
    soloLectura: true,
    correr: async (a) => {
      const { reel } = reelEn(a.ruta)
      return revisarReel(reel, mesaPorId(reel.mesaId), leerReglas(carpeta()))
    }
  },
  {
    nombre: 'exportar_para_consola',
    titulo: 'Exportar para armar el video',
    descripcion: 'Escribe en la carpeta del reel script.md, flow-prompts.md, timeline.json, kit.json, las skills motor y mesa-studio, .mcp.json y CLAUDE.md/AGENTS.md. Después se arma el video con la skill motor.',
    entrada: { ruta },
    correr: async (a) => {
      const { ruta: r, reel } = reelEn(a.ruta)
      return exportarParaConsola(r, reel, mesaPorId(reel.mesaId))
    }
  },
  {
    nombre: 'proponer_ideas',
    titulo: 'Proponer ideas de reel con la IA de la app',
    descripcion: 'Pide a la IA elegida en la app (suscripción o API) de 3 a 5 ideas para la mesa, siguiendo la conversación que pases. Devuelve {mensaje, ideas:[{titulo, gancho, resumen}]}. Tú también puedes proponer ideas por tu cuenta; cuando el usuario acepte una, usa crear_reel con esa idea y luego escribe el guion. Necesita la app abierta.',
    entrada: {
      mesaId: z.string(),
      conversacion: z.array(z.object({ quien: z.enum(['tu', 'ia']), texto: z.string() })).optional().describe('Lo hablado hasta ahora: "tu" = el usuario, "ia" = la IA.'),
      proveedor: proveedorOpcional
    },
    correr: async (a) => llamarApp('proponer_ideas', { mesaId: mesaPorId(String(a.mesaId)).id, conversacion: a.conversacion ?? [], proveedor: a.proveedor })
  },
  {
    nombre: 'vista_previa',
    titulo: 'Ver cómo quedaría el reel',
    descripcion: 'Arma la vista previa del reel con las imágenes, la voz y los cortes según la voz ([GOLPE] = destello, [SALTO] = corte a negro). Devuelve qué falta (escenas sin imagen, voz, tiempos reales). Si la app está abierta, la muestra en pantalla para el usuario.',
    entrada: { ruta },
    soloLectura: true,
    correr: async (a) => {
      const { ruta: r, reel } = reelEn(a.ruta)
      const { resumen } = vistaDelReel(carpeta(), r, reel, mesaPorId(reel.mesaId))
      let enPantalla = false
      if (leerPuente()) enPantalla = Boolean(await llamarApp('vista_previa', { ruta: r }).catch(() => false))
      return { ...resumen, enPantalla }
    }
  },
  {
    nombre: 'preparar_subida',
    titulo: 'Preparar la subida a una red',
    descripcion: 'Prepara la subida a Facebook (como borrador) o YouTube (como privado) y le muestra al usuario, en la app, el resumen y el chequeo de reglas para que él confirme o cancele. Esta herramienta NO publica. Necesita la app abierta.',
    entrada: {
      ruta,
      red: z.enum(['facebook', 'youtube']),
      video: z.string().optional().describe('Ruta del video. Si no la pones, se usa out/reel.mp4 del reel.')
    },
    correr: async (a) => {
      const { ruta: r } = reelEn(a.ruta)
      const video = a.video ? String(a.video) : archivosDelReel(r).video
      if (!video) throw new Error('No encuentro el video. Renderiza out/reel.mp4 con la skill motor o pasa la ruta.')
      return llamarApp('preparar_subida', { ruta: r, red: a.red, video })
    }
  }
]

export function buscarHerramienta(nombre: string): Herramienta {
  const h = HERRAMIENTAS.find((x) => x.nombre === nombre)
  if (!h) throw new Error(`No existe la herramienta "${nombre}". Disponibles: ${HERRAMIENTAS.map((x) => x.nombre).join(', ')}`)
  return h
}

/** Valida la entrada con el mismo esquema que ve la IA y corre la herramienta. */
export async function correrHerramienta(nombre: string, args: unknown): Promise<unknown> {
  const h = buscarHerramienta(nombre)
  const datos = z.object(h.entrada).parse(args ?? {})
  return h.correr(datos as Record<string, unknown>)
}
