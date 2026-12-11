# CONTEXTO — Mesa Studio

## Objetivo
App de escritorio pública (MIT) para producir reels por página ("mesas"): guion con IA, voz con ElevenLabs (web o API), imágenes con Google Flow, video con Remotion (skill motor), chequeo de reglas y subida a redes con confirmación del usuario.

## Stack
Electron 45 + electron-vite + React 19 + TypeScript + zod 4 + MCP SDK. Sin base de datos: `~/MesaStudio/<mesa>/<reel>/` con `reel.json`.

## Qué funciona (v0.3.0)
- Reel guiado en 5 pasos: ideas en diálogo con la IA → "acepto" → guion con [GOLPE]/[SALTO] → imágenes en la ventana de Flow → voz → vista previa.
- Guiones con Claude Code (`claude -p`) o Codex (`codex exec`) usando la suscripción del usuario, o por API (Anthropic / OpenAI).
- Voz por la web de ElevenLabs (ventana integrada con sesión persistente `persist:elevenlabs`): pega el guion, el usuario da clic en generar y la descarga se guarda como `voice.mp3`. La API queda como opción.
- Tiempos por palabra: STT de ElevenLabs si hay clave, si no Whisper local, si no estimados con aviso.
- Flow en navegador integrado con sesión persistente: llenar prompt (semiautomático), modo copiar, lote opcional.
- Vista previa con @remotion/player (composición básica propia, cortes anclados a la voz, golpe = destello y zoom, salto = corte a negro, subtítulos de 3 palabras). Archivos servidos por el protocolo `mesa://` solo dentro del espacio de trabajo.
- Opción de carpeta de un proyecto Remotion del usuario: copia los archivos del reel a `public/mesa/<reel>/` y abre Remotion Studio.
- Chequeo de reglas (etiqueta de IA, licencias, duración, gancho, hashtags, cebo, datos personales, reglas de la mesa).
- Facebook Reels (borrador) y YouTube (privado) en dos pasos con confirmación en la ventana.
- Servidor MCP `mesa-studio` y comandos `npm run mesa` con las mismas 21 herramientas (nuevas: `proponer_ideas`, `elevenlabs_web_llenar`, `vista_previa`).
- Pruebas: lógica de guion, timeline, reglas, ideas, vista, Whisper, protocolo `mesa://` y MCP de punta a punta.

## Pendiente
- Probar con cuentas reales: CLIs, ElevenLabs web (selectores en `src/main/eleven/selectores.ts` son supuestos; elevenlabs.io no cargó en el entorno de desarrollo), Flow (selectores supuestos), Graph API de Facebook, YouTube.
- Probar Whisper real, Remotion Studio y la copia a un proyecto Remotion real.
- Diálogo con varias voces.
- TikTok e Instagram.

## Decisiones
- Tomada: carpetas locales en vez de Postgres (igual al flujo actual de una carpeta por reel con la CLI).
- Tomada: la IA nunca publica ni marca la etiqueta de IA; solo prepara y el usuario confirma.
- Tomada: Flow solo semiautomático por defecto por riesgo de bloqueo de la cuenta.
- Tomada: en modo suscripción se quita ANTHROPIC_API_KEY / OPENAI_API_KEY del entorno de la CLI para no cobrar por API.
- Descartada: guardar claves en el repo o pasarlas a la IA.
- Tomada: Remotion se usa como dependencia (licencia propia: gratis para personas y equipos chicos; empresas más grandes necesitan licencia). No se copia código del kit privado del usuario al repo.
- Tomada: para pegar en ElevenLabs se usa `insertText` sobre la caja enfocada (funciona con editores contenteditable) y luego se verifica el largo.
- Tomada: ninguna herramienta da clic en generar en Flow ni en ElevenLabs.
