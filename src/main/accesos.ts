import type { Ajustes, EstadoAcceso } from '@shared/types'
import type { CLI, EstadoCLI } from './ai/cli'

/** Lista de accesos que la app pide al correrla, con pasos para conseguir cada uno. */
export interface Extras { elevenConSesion: boolean; whisper: boolean }

export function estadoAccesos(a: Ajustes, flowConSesion: boolean, clis: Record<CLI, EstadoCLI>, x: Extras = { elevenConSesion: false, whisper: false }): EstadoAcceso[] {
  const vozPorApi = Boolean(a.elevenlabsApiKey && a.elevenlabsVozId)
  return [
    {
      id: 'claude-cli', nombre: 'Claude Code con tu suscripción', listo: clis.claude.instalado, opcional: a.proveedor !== 'claude-cli',
      para: `Escribir guiones con tu plan Pro o Max, sin clave de API. ${clis.claude.instalado ? `Versión ${clis.claude.version}.` : ''}`,
      pasos: [
        'Instala Claude Code: en una terminal corre  npm install -g @anthropic-ai/claude-code',
        'Corre  claude  una vez y entra con tu cuenta de claude.ai (Pro o Max).',
        'Vuelve aquí y dale a "Probar". Si tienes ANTHROPIC_API_KEY en tu sistema, la app la ignora en este modo para que use tu suscripción.'
      ]
    },
    {
      id: 'codex-cli', nombre: 'Codex con tu suscripción de ChatGPT', listo: clis.codex.instalado && clis.codex.sesion !== false, opcional: a.proveedor !== 'codex-cli',
      para: `Escribir guiones con tu plan de ChatGPT, sin clave de API. ${clis.codex.instalado ? clis.codex.detalle : ''}`,
      pasos: [
        'Instala Codex: en una terminal corre  npm install -g @openai/codex',
        'Corre  codex login  y entra con tu cuenta de ChatGPT.',
        'Vuelve aquí y dale a "Probar".'
      ]
    },
    {
      id: 'claude', nombre: 'Claude por API (opcional)', listo: Boolean(a.anthropicApiKey), opcional: a.proveedor !== 'claude',
      para: 'Alternativa por clave de API (se cobra aparte de tu suscripción).',
      pasos: [
        'Entra a console.anthropic.com con tu cuenta (es distinta de claude.ai).',
        'Ve a Settings > API Keys y crea una clave.',
        'Pégala aquí en "Clave de Anthropic". Se guarda cifrada en tu computadora.'
      ]
    },
    {
      id: 'openai', nombre: 'GPT por API (opcional)', listo: Boolean(a.openaiApiKey), opcional: a.proveedor !== 'openai',
      para: 'Alternativa por clave de API (se cobra aparte de tu suscripción).',
      pasos: [
        'Entra a platform.openai.com y ve a API keys.',
        'Crea una clave y pégala en "Clave de OpenAI".',
        'Revisa en "Modelo de OpenAI" que el nombre del modelo sea uno que tu cuenta tenga.'
      ]
    },
    {
      id: 'elevenlabs-web', nombre: 'ElevenLabs con tu suscripción', listo: x.elevenConSesion, opcional: vozPorApi,
      para: 'Hacer la voz en la web de ElevenLabs dentro de la app, con tu plan, sin clave de API.',
      pasos: [
        'Abre la pestaña Voz en ElevenLabs de la app e inicia sesión ahí mismo. La sesión queda guardada solo en tu computadora.',
        'La app pega el guion; tú eliges la voz, le das a generar y descargas. La descarga queda como voice.mp3 del reel.',
        'Los tiempos de cada palabra salen solos: con la clave de ElevenLabs si la pusiste, o con Whisper instalado en tu compu.'
      ]
    },
    {
      id: 'elevenlabs', nombre: 'ElevenLabs por API (opcional)', listo: vozPorApi, opcional: true,
      para: 'Generar la voz con tiempos exactos de un clic, y sacar tiempos de audios hechos fuera. Gasta créditos de tu cuenta.',
      pasos: [
        'En elevenlabs.io abre tu perfil > API Keys y crea una clave con permiso de Text to Speech y Speech to Text.',
        'En Voices copia el Voice ID de la voz que usas.',
        'Pega la clave y el Voice ID aquí.'
      ]
    },
    {
      id: 'whisper', nombre: 'Whisper en tu compu (opcional)', listo: x.whisper, opcional: true,
      para: 'Sacar los tiempos de cada palabra de la voz bajada de la web, gratis y sin internet, si no usas la clave de ElevenLabs.',
      pasos: [
        'Instala Python 3 y ffmpeg.',
        'En una terminal corre  pip install -U openai-whisper',
        'Comprueba que  whisper --help  funciona y vuelve a abrir la app. Sin Whisper ni clave, la app estima los tiempos y te avisa.'
      ]
    },
    {
      id: 'remotion', nombre: 'Tu proyecto Remotion (opcional)', listo: Boolean(a.remotionCarpeta), opcional: true,
      para: 'Llevar cada reel a tu proyecto Remotion con tu kit para verlo y renderizarlo ahí. Sin él, la vista previa usa una composición básica incluida.',
      pasos: [
        'Escribe abajo la carpeta de tu proyecto Remotion (la que tiene package.json).',
        'En la Vista previa usa "Llevar a mi proyecto Remotion": copia voz, imágenes y tiempos a public/mesa/<reel>/ sin tocar tus componentes.'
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
