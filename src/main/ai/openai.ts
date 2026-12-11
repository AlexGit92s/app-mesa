import OpenAI from 'openai'
import { esquemaGuion, validarGuion } from './esquema'
import type { GuionReel } from '@shared/types'

export async function escribirConOpenAI(opts: {
  apiKey: string
  modelo: string
  sistema: string
  pedido: string
}): Promise<GuionReel> {
  const client = new OpenAI({ apiKey: opts.apiKey })
  const res = await client.responses.create({
    model: opts.modelo,
    instructions: opts.sistema,
    input: opts.pedido,
    text: { format: { type: 'json_schema', name: 'guion_reel', schema: esquemaGuion(), strict: true } }
  })
  return validarGuion(res.output_text)
}

export async function preguntarAOpenAI(apiKey: string, modelo: string, pregunta: string): Promise<string> {
  const client = new OpenAI({ apiKey })
  const res = await client.responses.create({ model: modelo, input: pregunta })
  return res.output_text
}
