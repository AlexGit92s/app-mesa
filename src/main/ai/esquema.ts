import { z } from 'zod'
import { GuionReel } from '@shared/types'

type Nodo = Record<string, unknown>

/** JSON Schema estricto del guion: todos los campos obligatorios y sin propiedades extra (sirve para Claude y OpenAI). */
export function esquemaGuion(): Nodo {
  const s = z.toJSONSchema(GuionReel, { io: 'input' }) as Nodo
  const limpiar = (n: unknown): void => {
    if (!n || typeof n !== 'object') return
    const o = n as Nodo
    delete o.$schema
    delete o.default
    if (o.type === 'object' && o.properties) {
      o.additionalProperties = false
      o.required = Object.keys(o.properties as Nodo)
    }
    for (const v of Object.values(o)) {
      if (Array.isArray(v)) v.forEach(limpiar)
      else limpiar(v)
    }
  }
  limpiar(s)
  return s
}

export function validarGuion(texto: string): GuionReel {
  const limpio = texto.trim().replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '')
  return GuionReel.parse(JSON.parse(limpio))
}
