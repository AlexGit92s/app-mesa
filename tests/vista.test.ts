import { describe, expect, it } from 'vitest'
import { rutaDeUrlMesa } from '../src/main/protocolo'
import { construirTimeline } from '../src/shared/timeline'
import { agruparSubtitulos, armarVista, imagenDeEscena, palabrasEstimadas } from '../src/shared/vista'
import { palabrasDesdeWhisper } from '../src/shared/whisper'
import { guion, mesa } from './fixture'

const palabras = guion.guion.flatMap((l) => l.texto.split(' ')).map((p, i) => ({ palabra: p, inicio: i * 0.5, fin: i * 0.5 + 0.45 }))

describe('Whisper', () => {
  it('convierte segments[].words[] en words.json', () => {
    const r = palabrasDesdeWhisper({ segments: [{ words: [{ word: ' Hola', start: 0.1, end: 0.4 }, { word: ' mundo.', start: 0.4, end: 0.9 }, { word: '', start: 1, end: 2 }] }] })
    expect(r).toEqual([{ palabra: 'Hola', inicio: 0.1, fin: 0.4 }, { palabra: 'mundo.', inicio: 0.4, fin: 0.9 }])
  })
})

describe('vista previa', () => {
  it('encuentra la imagen de cada escena por su número', () => {
    const archivos = ['01-flow_abc.png', '02.jpg', '3_otro.webp', '10-x.png']
    expect(imagenDeEscena(1, archivos)).toBe('01-flow_abc.png')
    expect(imagenDeEscena(2, archivos)).toBe('02.jpg')
    expect(imagenDeEscena(3, archivos)).toBe('3_otro.webp')
    expect(imagenDeEscena(10, archivos)).toBe('10-x.png')
    expect(imagenDeEscena(4, archivos)).toBeNull()
  })

  it('agrupa subtítulos de hasta 3 palabras y corta en fin de frase', () => {
    const g = agruparSubtitulos([
      { palabra: 'La', inicio: 0, fin: 0.2 }, { palabra: 'carta.', inicio: 0.2, fin: 0.5 },
      { palabra: 'Marta', inicio: 0.6, fin: 0.9 }, { palabra: 'la', inicio: 0.9, fin: 1 }, { palabra: 'abrió', inicio: 1, fin: 1.3 }, { palabra: 'sola', inicio: 1.3, fin: 1.6 }
    ])
    expect(g.map((x) => x.texto)).toEqual(['La carta.', 'Marta la abrió', 'sola'])
  })

  it('las imágenes entran cuando la voz dice su ancla, y los golpes y saltos quedan en su cuadro', () => {
    const t = construirTimeline(guion, mesa, palabras)
    const v = armarVista({ guion, timeline: t, imagenes: ['01-a.png', '03-c.png'], palabras, voz: true, musica: false, url: (a) => `mesa://espacio/r/${a}` })
    expect(v.escenas.map((e) => e.desde)).toEqual([0, Math.round(6 * 0.5 * 30), Math.round(21 * 0.5 * 30)])
    expect(v.escenas[0].src).toBe('mesa://espacio/r/images/01-a.png')
    expect(v.escenas[1].src).toBeNull()
    expect(v.escenas[0].hasta).toBe(v.escenas[1].desde)
    expect(v.golpes.map((x) => x.tipo)).toEqual(['golpe', 'salto'])
    expect(v.voz).toBe('mesa://espacio/r/voice.mp3')
    expect(v.musica).toBeNull()
    expect(v.duracionFrames).toBe(Math.round((t.voiceSeconds + 3) * 30))
    expect(v.final.desde).toBe(Math.round(t.voiceSeconds * 30))
    expect(v.tiemposReales).toBe(true)
  })

  it('sin words.json estima palabras dentro de la duración', () => {
    const ps = palabrasEstimadas(guion, 20)
    expect(ps.length).toBe(palabras.length)
    expect(ps.at(-1)!.fin).toBeLessThanOrEqual(20.01)
  })
})

describe('mesa://', () => {
  const base = process.platform === 'win32' ? 'C:\\trabajo' : '/trabajo'
  it('solo sirve archivos permitidos dentro de la carpeta de trabajo', () => {
    expect(rutaDeUrlMesa('mesa://espacio/mesa/r1/images/01-a.png', base)).toContain('01-a.png')
    expect(rutaDeUrlMesa('mesa://espacio/mesa/r1/voice.mp3', base)).toContain('voice.mp3')
    // La URL se normaliza antes: un "../" codificado nunca sale de la carpeta.
    const r = rutaDeUrlMesa('mesa://espacio/mesa/%2E%2E/%2E%2E/%2E%2E/etc/passwd.png', base)
    expect(r === null || r.startsWith(base)).toBe(true)
    expect(rutaDeUrlMesa('mesa://espacio/mesa/..%2F..%2Fsecreto.png', base)).toBeNull()
    expect(rutaDeUrlMesa('mesa://espacio/mesa/r1/.env', base)).toBeNull()
    expect(rutaDeUrlMesa('mesa://espacio/mesa/r1/reel.json', base)).toBeNull()
    expect(rutaDeUrlMesa('mesa://otro/mesa/r1/voice.mp3', base)).toBeNull()
    expect(rutaDeUrlMesa('file:///trabajo/voice.mp3', base)).toBeNull()
  })
})
