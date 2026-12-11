import type { Ajustes, EstadoAcceso } from '@shared/types'

/** Lista de accesos que la app pide al correrla, con pasos para conseguir cada uno. */
export function estadoAccesos(a: Ajustes, flowConSesion: boolean): EstadoAcceso[] {
  return [
    {
      id: 'claude', nombre: 'Claude (Anthropic)', listo: Boolean(a.anthropicApiKey), opcional: a.proveedor !== 'claude',
      para: 'Escribir y ajustar guiones con Claude.',
      pasos: [
        'Entra a console.anthropic.com con tu cuenta (es distinta de claude.ai).',
        'Ve a Settings > API Keys y crea una clave.',
        'Pégala aquí en "Clave de Anthropic". Se guarda cifrada en tu computadora.'
      ]
    },
    {
      id: 'openai', nombre: 'GPT (OpenAI)', listo: Boolean(a.openaiApiKey), opcional: a.proveedor !== 'openai',
      para: 'Escribir y ajustar guiones con GPT.',
      pasos: [
        'Entra a platform.openai.com y ve a API keys.',
        'Crea una clave y pégala en "Clave de OpenAI".',
        'Revisa en "Modelo de OpenAI" que el nombre del modelo sea uno que tu cuenta tenga.'
      ]
    },
    {
      id: 'elevenlabs', nombre: 'ElevenLabs', listo: Boolean(a.elevenlabsApiKey && a.elevenlabsVozId), opcional: false,
      para: 'Generar la voz y los tiempos por palabra (words.json).',
      pasos: [
        'En elevenlabs.io abre tu perfil > API Keys y crea una clave con permiso de Text to Speech y Speech to Text.',
        'En Voices copia el Voice ID de la voz que usas.',
        'Pega la clave y el Voice ID aquí.'
      ]
    },
    {
      id: 'flow', nombre: 'Google Flow', listo: flowConSesion, opcional: false,
      para: 'Generar imágenes y clips desde el navegador de la app.',
      pasos: [
        'Abre la pestaña Flow de la app.',
        'Inicia sesión con tu cuenta de Google ahí mismo. La sesión queda guardada solo en tu computadora.',
        'Si Google dice que el navegador no es seguro, usa el modo portapapeles: la app copia cada prompt y tú lo pegas en Flow en tu navegador normal.'
      ]
    },
    {
      id: 'facebook', nombre: 'Página de Facebook', listo: Boolean(a.facebookPageId && a.facebookPageToken), opcional: true,
      para: 'Subir reels a tu página (siempre te pide confirmar).',
      pasos: [
        'En developers.facebook.com crea una app tipo Business.',
        'Con el Explorador de la Graph API genera un token de página con pages_manage_posts, pages_read_engagement y pages_show_list.',
        'Cámbialo por un token de larga duración y pégalo aquí junto con el ID de la página.'
      ]
    },
    {
      id: 'youtube', nombre: 'YouTube', listo: Boolean(a.youtubeClientId && a.youtubeClientSecret && a.youtubeRefreshToken), opcional: true,
      para: 'Subir Shorts a tu canal (por defecto como privados).',
      pasos: [
        'En console.cloud.google.com crea un proyecto y activa YouTube Data API v3.',
        'Crea credenciales OAuth tipo "App de escritorio" y copia Client ID y Client Secret.',
        'Usa el botón "Conectar YouTube" de la app para obtener el refresh token.'
      ]
    }
  ]
}
