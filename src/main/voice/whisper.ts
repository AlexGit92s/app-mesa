import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { Palabra } from '@shared/guion'
import { palabrasDesdeWhisper } from '@shared/whisper'
import { ejecutar } from '../ai/cli'

/**
 * Tiempos por palabra con Whisper instalado en tu compu (gratis, sin internet).
 * Se instala con: pip install -U openai-whisper  (necesita ffmpeg).
 */
export async function hayWhisper(): Promise<boolean> {
  const r = await ejecutar('whisper', ['--help'], { timeoutMs: 20_000 })
  return r.codigo === 0
}

export async function tiemposConWhisper(archivo: string, idioma: string, modelo: string): Promise<Palabra[]> {
  const tmp = mkdtempSync(join(tmpdir(), 'mesa-whisper-'))
  try {
    const r = await ejecutar('whisper', [
      archivo, '--model', modelo || 'small', '--language', idioma || 'es',
      '--word_timestamps', 'True', '--output_format', 'json', '--output_dir', tmp
    ], { timeoutMs: 30 * 60_000 })
    const json = readdirSync(tmp).find((f) => f.endsWith('.json'))
    if (r.codigo !== 0 || !json) throw new Error(`Whisper no terminó: ${(r.error || r.salida).trim().split('\n').slice(-3).join(' ')}`)
    const palabras = palabrasDesdeWhisper(JSON.parse(readFileSync(join(tmp, json), 'utf8')))
    if (!palabras.length) throw new Error('Whisper no devolvió palabras con tiempo.')
    return palabras
  } finally {
    rmSync(tmp, { recursive: true, force: true })
  }
}
