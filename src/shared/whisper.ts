import type { Palabra } from './guion'

interface PalabraWhisper { word?: string; text?: string; start?: number; end?: number }
interface SalidaWhisper { segments?: { words?: PalabraWhisper[]; start?: number; end?: number; text?: string }[] }

/**
 * Convierte el JSON de Whisper (openai-whisper con --word_timestamps True, o whisper-ctranslate2)
 * al formato de words.json: [{ palabra, inicio, fin }].
 */
export function palabrasDesdeWhisper(salida: SalidaWhisper): Palabra[] {
  const out: Palabra[] = []
  for (const s of salida.segments ?? []) {
    for (const w of s.words ?? []) {
      const palabra = String(w.word ?? w.text ?? '').trim()
      if (!palabra || typeof w.start !== 'number' || typeof w.end !== 'number') continue
      out.push({ palabra, inicio: Math.round(w.start * 1000) / 1000, fin: Math.round(w.end * 1000) / 1000 })
    }
  }
  return out
}
