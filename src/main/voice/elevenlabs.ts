import { writeFileSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { basename, join } from 'node:path'
import { palabrasDesdeAlignment, type Palabra } from '@shared/guion'

const API = 'https://api.elevenlabs.io/v1'

interface Alignment {
  characters: string[]
  character_start_times_seconds: number[]
  character_end_times_seconds: number[]
}

/**
 * Genera la voz con tiempos (text-to-speech/{voice_id}/with-timestamps) y guarda
 * voice.mp3, alignment.json y words.json en la carpeta del reel.
 */
export async function generarVoz(opts: {
  apiKey: string
  vozId: string
  modelo: string
  texto: string
  carpeta: string
}): Promise<{ segundos: number; palabras: Palabra[] }> {
  const res = await fetch(`${API}/text-to-speech/${encodeURIComponent(opts.vozId)}/with-timestamps?output_format=mp3_44100_128`, {
    method: 'POST',
    headers: { 'xi-api-key': opts.apiKey, 'Content-Type': 'application/json' },
    body: JSON.stringify({ text: opts.texto, model_id: opts.modelo })
  })
  if (!res.ok) throw new Error(`ElevenLabs respondió ${res.status}: ${(await res.text()).slice(0, 300)}`)
  const data = (await res.json()) as { audio_base64: string; alignment?: Alignment; normalized_alignment?: Alignment }
  writeFileSync(join(opts.carpeta, 'voice.mp3'), Buffer.from(data.audio_base64, 'base64'))
  const alignment = data.alignment ?? data.normalized_alignment
  if (!alignment) throw new Error('ElevenLabs no devolvió tiempos. Usa "Sacar tiempos de voice.mp3".')
  writeFileSync(join(opts.carpeta, 'alignment.json'), JSON.stringify(alignment))
  const palabras = palabrasDesdeAlignment(alignment)
  writeFileSync(join(opts.carpeta, 'words.json'), JSON.stringify(palabras, null, 1))
  const segundos = alignment.character_end_times_seconds.at(-1) ?? 0
  return { segundos, palabras }
}

/**
 * Para una voz hecha fuera de la app (por ejemplo en la web de ElevenLabs):
 * Speech to Text con tiempos por palabra.
 */
export async function tiemposDesdeAudio(opts: { apiKey: string; archivo: string; carpeta: string; idioma?: string }): Promise<{ segundos: number; palabras: Palabra[] }> {
  const form = new FormData()
  form.append('file', new Blob([await readFile(opts.archivo)]), basename(opts.archivo))
  form.append('model_id', 'scribe_v2')
  form.append('timestamps_granularity', 'word')
  if (opts.idioma) form.append('language_code', opts.idioma)
  const res = await fetch(`${API}/speech-to-text`, { method: 'POST', headers: { 'xi-api-key': opts.apiKey }, body: form })
  if (!res.ok) throw new Error(`ElevenLabs STT respondió ${res.status}: ${(await res.text()).slice(0, 300)}`)
  const data = (await res.json()) as { words?: { text: string; start: number; end: number; type?: string }[] }
  const palabras: Palabra[] = (data.words ?? [])
    .filter((w) => (w.type ?? 'word') === 'word')
    .map((w) => ({ palabra: w.text, inicio: w.start, fin: w.end }))
  writeFileSync(join(opts.carpeta, 'words.json'), JSON.stringify(palabras, null, 1))
  return { segundos: palabras.at(-1)?.fin ?? 0, palabras }
}
