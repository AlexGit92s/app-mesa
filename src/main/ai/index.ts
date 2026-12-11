import { promptAjustar, promptEscribir, promptSistema } from '@shared/prompts'
import type { Ajustes, GuionReel, Mesa, ProveedorIA } from '@shared/types'
import { escribirConClaude, preguntarAClaude } from './claude'
import { escribirConOpenAI, preguntarAOpenAI } from './openai'

function credenciales(a: Ajustes, p: ProveedorIA): { apiKey: string; modelo: string } {
  if (p === 'claude') {
    if (!a.anthropicApiKey) throw new Error('Falta la clave de Anthropic. Ve a Accesos.')
    return { apiKey: a.anthropicApiKey, modelo: a.claudeModelo }
  }
  if (!a.openaiApiKey) throw new Error('Falta la clave de OpenAI. Ve a Accesos.')
  return { apiKey: a.openaiApiKey, modelo: a.openaiModelo }
}

export async function escribirGuion(a: Ajustes, p: ProveedorIA, mesa: Mesa, idea: string): Promise<GuionReel> {
  const c = credenciales(a, p)
  const args = { ...c, sistema: promptSistema(mesa), pedido: promptEscribir(idea, mesa) }
  return p === 'claude' ? escribirConClaude(args) : escribirConOpenAI(args)
}

export async function ajustarGuion(a: Ajustes, p: ProveedorIA, mesa: Mesa, guion: GuionReel, instruccion: string): Promise<GuionReel> {
  const c = credenciales(a, p)
  const args = { ...c, sistema: promptSistema(mesa), pedido: promptAjustar(guion, instruccion) }
  return p === 'claude' ? escribirConClaude(args) : escribirConOpenAI(args)
}

export async function preguntar(a: Ajustes, p: ProveedorIA, pregunta: string): Promise<string> {
  const c = credenciales(a, p)
  return p === 'claude' ? preguntarAClaude(c.apiKey, c.modelo, pregunta) : preguntarAOpenAI(c.apiKey, c.modelo, pregunta)
}
