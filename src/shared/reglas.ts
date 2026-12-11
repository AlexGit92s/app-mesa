import { contarPalabras, duracionEstimada } from './guion'
import type { Mesa, Reel, ResultadoRegla } from './types'

export interface ConfigReglas {
  duracion: { minSeg: number; maxSeg: number; nota?: string }
  ganchoMaxPalabrasPrimeraLinea: number
  hashtagsMax: number
  publicacionMaxCaracteres: number
  ceboDeInteraccion: string[]
  datosPersonales: string[]
  origenesQuePidenLicencia: string[]
}

/**
 * Chequeo de reglas antes de publicar. No decide por ti: marca errores (bloquean publicar)
 * y avisos (puedes seguir). Las reglas propias de la mesa se muestran como lista para revisar a mano.
 */
export function revisarReel(reel: Reel, mesa: Mesa, cfg: ConfigReglas): ResultadoRegla[] {
  const r: ResultadoRegla[] = []
  const g = reel.guion
  if (!g) return [{ id: 'guion', nivel: 'error', mensaje: 'El reel todavía no tiene guion.' }]

  // 1. Etiqueta de IA (Meta exige marcar el contenido realista hecho o editado con IA).
  if (reel.usaIA.imagenes || reel.usaIA.voz) {
    r.push(
      reel.etiquetaIAConfirmada
        ? { id: 'etiqueta-ia', nivel: 'ok', mensaje: 'Confirmaste que activarás la etiqueta de contenido hecho con IA.' }
        : { id: 'etiqueta-ia', nivel: 'error', mensaje: 'El reel usa imágenes o voz hechas con IA. Confirma que activarás la etiqueta de IA al publicar.' }
    )
  }

  // 2. Licencias de cada recurso.
  const sinLicencia = reel.recursos.filter(
    (x) => cfg.origenesQuePidenLicencia.includes(x.origen) && !x.licencia.trim()
  )
  for (const x of sinLicencia) {
    r.push({
      id: `licencia:${x.archivo}`,
      nivel: x.origen === 'desconocido' ? 'error' : 'aviso',
      mensaje: x.origen === 'desconocido'
        ? `${x.archivo}: no se sabe de dónde salió. Cámbialo o anota su licencia.`
        : `${x.archivo}: anota la licencia (${x.origen}).`
    })
  }
  const musica = reel.recursos.filter((x) => x.tipo === 'musica')
  if (musica.length === 0) {
    r.push({ id: 'musica', nivel: 'aviso', mensaje: 'No hay música registrada. Si usas una, anótala con su licencia.' })
  }
  if (!sinLicencia.length && reel.recursos.length) {
    r.push({ id: 'licencias', nivel: 'ok', mensaje: 'Todos los recursos tienen origen y licencia.' })
  }

  // 3. Duración.
  const dur = reel.vozSegundos ?? duracionEstimada(g.guion)
  if (dur < cfg.duracion.minSeg) {
    r.push({ id: 'duracion', nivel: 'aviso', mensaje: `Dura ${dur} s, menos de ${cfg.duracion.minSeg} s. ${cfg.duracion.nota ?? ''}`.trim() })
  } else if (dur > cfg.duracion.maxSeg) {
    r.push({ id: 'duracion', nivel: 'aviso', mensaje: `Dura ${dur} s, más de ${cfg.duracion.maxSeg} s.` })
  } else {
    r.push({ id: 'duracion', nivel: 'ok', mensaje: `Duración ${dur} s${reel.vozSegundos ? '' : ' (estimada)'}.` })
  }

  // 4. Gancho: voz desde el segundo 0 con una frase corta.
  const primera = g.guion[0]?.texto ?? ''
  if (!g.gancho.lineas.length) r.push({ id: 'gancho', nivel: 'aviso', mensaje: 'Falta el texto del gancho para el cuadro 0.' })
  if (contarPalabras(primera) > cfg.ganchoMaxPalabrasPrimeraLinea) {
    r.push({ id: 'gancho-voz', nivel: 'aviso', mensaje: `La primera frase tiene ${contarPalabras(primera)} palabras; el gancho funciona mejor corto.` })
  }

  // 5. Cebo de interacción (Meta baja el alcance).
  const textoTodo = [g.publicacion.texto, ...g.guion.map((l) => l.texto)].join('\n').toLowerCase()
  const cebos = cfg.ceboDeInteraccion.filter((c) => textoTodo.includes(c.toLowerCase()))
  if (cebos.length) r.push({ id: 'cebo', nivel: 'aviso', mensaje: `Posible cebo de interacción: ${cebos.join(', ')}.` })

  // 6. Publicación.
  if (g.publicacion.hashtags.length > cfg.hashtagsMax) {
    r.push({ id: 'hashtags', nivel: 'aviso', mensaje: `${g.publicacion.hashtags.length} hashtags; el máximo configurado es ${cfg.hashtagsMax}.` })
  }
  if (g.publicacion.texto.length > cfg.publicacionMaxCaracteres) {
    r.push({ id: 'publicacion-larga', nivel: 'aviso', mensaje: 'El texto de la publicación es muy largo.' })
  }

  // 7. Datos personales en el texto público.
  const datos = cfg.datosPersonales.filter((re) => new RegExp(re, 'i').test(g.publicacion.texto))
  if (datos.length) r.push({ id: 'datos', nivel: 'aviso', mensaje: 'La publicación parece tener un teléfono o correo. Revísalo.' })

  // 8. Reglas propias de la mesa: se revisan a mano.
  for (const [i, regla] of mesa.reglasExtra.entries()) {
    r.push({ id: `mesa:${i}`, nivel: 'aviso', mensaje: `Revisa a mano: ${regla}` })
  }

  return r
}

export function puedePublicar(resultados: ResultadoRegla[]): boolean {
  return !resultados.some((x) => x.nivel === 'error')
}
