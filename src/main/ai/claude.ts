import Anthropic from '@anthropic-ai/sdk'
import { esquemaGuion, validarGuion } from './esquema'
import type { GuionReel } from '@shared/types'

export async function escribirConClaude(opts: {
  apiKey: string
  modelo: string
  sistema: string
  pedido: string
}): Promise<GuionReel> {
  const client = new Anthropic({ apiKey: opts.apiKey })
  const stream = client.beta.messages.stream({
    model: opts.modelo,
    max_tokens: 32000,
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    thinking: { type: 'adaptive' },
    system: opts.sistema,
    messages: [{ role: 'user', content: opts.pedido }],
    output_config: {
      effort: 'high',
      format: { type: 'json_schema', schema: esquemaGuion() }
    }
  })
  const msg = await stream.finalMessage()
  if (msg.stop_reason === 'refusal') {
    throw new Error('Claude no quiso escribir este guion. Cambia la idea o prueba con el otro proveedor.')
  }
  if (msg.stop_reason === 'max_tokens') throw new Error('La respuesta se cortó por largo. Pide un reel más corto.')
  const texto = msg.content.flatMap((b) => (b.type === 'text' ? [b.text] : [])).join('')
  return validarGuion(texto)
}

/** Pregunta libre (asistente de accesos). */
export async function preguntarAClaude(apiKey: string, modelo: string, pregunta: string): Promise<string> {
  const client = new Anthropic({ apiKey })
  const msg = await client.messages.create({
    model: modelo,
    max_tokens: 4000,
    output_config: { effort: 'low' },
    messages: [{ role: 'user', content: pregunta }]
  })
  return msg.content.flatMap((b) => (b.type === 'text' ? [b.text] : [])).join('')
}
