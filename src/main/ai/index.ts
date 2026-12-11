import { promptAjustar, promptEscribir, promptSistema } from '@shared/prompts'
import type { Ajustes, GuionReel, Mesa, ProveedorIA } from '@shared/types'
import { escribirConClaude, preguntarAClaude } from './claude'
import { escribirConCLI, preguntarConCLI } from './cli'
import { escribirConOpenAI, preguntarAOpenAI } from './openai'

function credenciales(a: Ajustes, p: 'claude' | 'openai'): { apiKey: string; modelo: string } {
  if (p === 'claude') {
    if (!a.anthropicApiKey) throw new Error('Falta la clave de Anthropic. Ve a Accesos, o elige Claude Code para usar tu suscripción.')
    return { apiKey: a.anthropicApiKey, modelo: a.claudeModelo }
  }
  if (!a.openaiApiKey) throw new Error('Falta la clave de OpenAI. Ve a Accesos, o elige Codex para usar tu suscripción de ChatGPT.')
  return { apiKey: a.openaiApiKey, modelo: a.openaiModelo }
}

async function escribir(a: Ajustes, p: ProveedorIA, sistema: string, pedido: string): Promise<GuionReel> {
  if (p === 'claude-cli') return escribirConCLI('claude', sistema, pedido)
  if (p === 'codex-cli') return escribirConCLI('codex', sistema, pedido)
  const c = credenciales(a, p)
  return p === 'claude' ? escribirConClaude({ ...c, sistema, pedido }) : escribirConOpenAI({ ...c, sistema, pedido })
}

export function escribirGuion(a: Ajustes, p: ProveedorIA, mesa: Mesa, idea: string): Promise<GuionReel> {
  return escribir(a, p, promptSistema(mesa), promptEscribir(idea, mesa))
}

export function ajustarGuion(a: Ajustes, p: ProveedorIA, mesa: Mesa, guion: GuionReel, instruccion: string): Promise<GuionReel> {
  return escribir(a, p, promptSistema(mesa), promptAjustar(guion, instruccion))
}

export async function preguntar(a: Ajustes, p: ProveedorIA, pregunta: string): Promise<string> {
  if (p === 'claude-cli') return preguntarConCLI('claude', pregunta)
  if (p === 'codex-cli') return preguntarConCLI('codex', pregunta)
  const c = credenciales(a, p)
  return p === 'claude' ? preguntarAClaude(c.apiKey, c.modelo, pregunta) : preguntarAOpenAI(c.apiKey, c.modelo, pregunta)
}
