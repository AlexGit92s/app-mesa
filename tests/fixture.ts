import type { GuionReel, Mesa, Reel } from '../src/shared/types'

export const mesa: Mesa = {
  id: 'm1', nombre: 'Historias de prueba', pagina: 'Página X', idioma: 'es', estilo: '', reglasExtra: ['Sin nombres reales'],
  kit: [{ nombre: 'headline', descripcion: '', campos: ['texto'] }], vozId: '', duracionObjetivoSeg: 60
}

export const guion: GuionReel = {
  titulo: 'La carta que llegó tarde',
  gancho: { lineas: ['¿QUIÉN LA', 'MANDÓ?'] },
  publicacion: { texto: 'Una carta llegó veinte años tarde.', hashtags: ['Misterio', '#Historias'] },
  portada: { arriba: 'VEINTE AÑOS', abajo: '¿QUIÉN LA MANDÓ?' },
  guion: [
    { hablante: 'NARRADOR', emocion: 'dramatic', texto: 'La carta llegó veinte años tarde.', marca: 'golpe' },
    { hablante: 'NARRADOR', emocion: 'serious', texto: 'Marta la abrió en la cocina, sola.', marca: 'ninguna' },
    { hablante: 'NARRADOR', emocion: 'slow', texto: 'Al día siguiente fue al correo del pueblo.', marca: 'salto' },
    { hablante: 'EMPLEADO', emocion: 'nervous', texto: 'Esa carta nunca salió de aquí, señora.', marca: 'ninguna' }
  ],
  personajes: [{ nombre: 'Marta', descripcionVisual: 'a 60-year-old woman' }],
  escenas: [
    { numero: 1, ancla: 'La carta llegó', promptImagen: 'old letter on a table', movimiento: 'push-in', transicion: 'cut', kit: 'headline' },
    { numero: 2, ancla: 'Marta la abrió', promptImagen: 'woman in kitchen', movimiento: 'pan-left', transicion: 'fade', kit: '' },
    { numero: 3, ancla: 'Esa carta nunca', promptImagen: 'post office clerk', movimiento: 'static', transicion: 'cut', kit: '' }
  ],
  musica: { prompt: 'soft piano' },
  preguntaFinal: '¿Quién crees que la mandó?'
}

export function reelCon(c: Partial<Reel> = {}): Reel {
  return {
    version: 1, id: 'r1', mesaId: 'm1', creado: '2026-12-11T00:00:00Z', proveedor: 'claude', idea: 'x', guion,
    recursos: [], vozSegundos: 30, usaIA: { imagenes: true, voz: true }, etiquetaIAConfirmada: false, ...c
  }
}
