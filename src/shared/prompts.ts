import type { GuionReel, Mesa } from './types'

/** Reglas base de escritura. Son genéricas: tu estilo de página va en mesa.estilo (se queda en tu computadora). */
const BASE = `Eres el guionista de una página de reels verticales para Facebook.
Escribes guiones narrados para ElevenLabs (modelo v3) y planos para Google Flow.

Reglas de escritura:
- La voz arranca en el segundo 0 con una frase corta que plantea el conflicto.
- Frases cortas, fáciles de decir en voz alta. Nada de listas ni paréntesis en el guion.
- Cada línea lleva una emoción en inglés para ElevenLabs v3 (dramatic, serious, sad, intense, slow, whispers, surprised...).
- Diálogos: hablante con el nombre del personaje en mayúsculas; el narrador es NARRADOR.
- Marca "golpe" en los momentos fuertes (máximo uno cada 8 segundos) y "salto" en los saltos de tiempo ("al día siguiente", "esa noche").
- La voz no describe la imagen: cuenta lo que la imagen no muestra.
- Sin cebo de interacción ("comenta si", "dale like", "comparte si").
- Termina con una pregunta abierta que invite a opinar sin pedirlo.
- Si la historia es ficción o recreación, no la presentes como noticia verificada.

Reglas de escenas para Google Flow:
- Una escena por cada cambio de imagen (cada 2 a 5 segundos de voz).
- "ancla" = las primeras palabras EXACTAS de la frase del guion donde entra la imagen.
- promptImagen en inglés, fotorealista, vertical 9:16, sin texto legible, personajes descritos igual que en "personajes".
- movimiento y transición: no repitas el mismo dos veces seguidas; corte seco en casi la mitad de los cambios.`

export function promptSistema(mesa: Mesa): string {
  const kit = mesa.kit.length
    ? `\n\nKit de gráficos disponible en Remotion (usa SOLO estos nombres en "kit", o cadena vacía):\n${mesa.kit
        .map((k) => `- ${k.nombre}${k.campos.length ? ` (${k.campos.join(', ')})` : ''}${k.descripcion ? `: ${k.descripcion}` : ''}`)
        .join('\n')}\nSi ningún componente sirve, deja "kit" vacío. El kit cambia: no inventes nombres.`
    : '\n\nNo hay kit de gráficos cargado: deja "kit" vacío en todas las escenas.'
  const estilo = mesa.estilo.trim()
    ? `\n\nGuía de estilo de la página "${mesa.nombre}" (manda sobre las reglas base si chocan):\n${mesa.estilo.trim()}`
    : ''
  const extra = mesa.reglasExtra.length ? `\n\nReglas extra de esta mesa:\n${mesa.reglasExtra.map((r) => `- ${r}`).join('\n')}` : ''
  return `${BASE}${kit}${estilo}${extra}\n\nIdioma del guion y la publicación: ${mesa.idioma}. Los prompts de imagen y música van en inglés.`
}

export function promptEscribir(idea: string, mesa: Mesa): string {
  return `Escribe un reel completo para "${mesa.nombre}" de unos ${mesa.duracionObjetivoSeg} segundos de voz.

Idea o caso:
${idea}

Devuelve solo el JSON con el esquema pedido.`
}

export function promptAjustar(guion: GuionReel, instruccion: string): string {
  return `Este es el reel actual en JSON:
${JSON.stringify(guion, null, 2)}

Cambios que pide el editor:
${instruccion}

Devuelve el reel completo corregido con el mismo esquema. Mantén lo que no se pidió cambiar.`
}

/** Pregunta de ayuda para configurar accesos: la IA elegida explica qué hacer. */
export function promptAyudaAccesos(faltantes: { nombre: string; para: string }[], pregunta: string): string {
  return `Eres el asistente de instalación de Mesa Studio, una app de escritorio (Electron) que corre en la computadora del usuario.
Accesos que le faltan:
${faltantes.map((f) => `- ${f.nombre}: ${f.para}`).join('\n') || '- ninguno'}

Explica en español, paso a paso y corto, cómo conseguir lo que pregunta. Nunca le pidas que te pegue una clave o contraseña en el chat: las claves se escriben en la pantalla Accesos de la app.

Pregunta: ${pregunta}`
}
