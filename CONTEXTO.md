# CONTEXTO — Mesa Studio

## Objetivo
App de escritorio pública (MIT) para producir reels por página ("mesas"): guion con IA, voz con ElevenLabs, imágenes con Google Flow, video con Remotion (skill motor), chequeo de reglas y subida a redes con confirmación del usuario.

## Stack
Electron 45 + electron-vite + React 19 + TypeScript + zod 4 + MCP SDK. Sin base de datos: `~/MesaStudio/<mesa>/<reel>/` con `reel.json`.

## Qué funciona (v0.2.0)
- Guiones con Claude Code (`claude -p`) o Codex (`codex exec`) usando la suscripción del usuario, o por API (Anthropic / OpenAI).
- Voz ElevenLabs con tiempos por palabra (`words.json`); tiempos desde un audio externo.
- Flow en navegador integrado con sesión persistente: llenar prompt (semiautomático), modo copiar, lote opcional.
- Chequeo de reglas (etiqueta de IA, licencias, duración, gancho, hashtags, cebo, datos personales, reglas de la mesa).
- Facebook Reels (borrador) y YouTube (privado) en dos pasos con confirmación en la ventana.
- Servidor MCP `mesa-studio` y comandos `npm run mesa` con las mismas 18 herramientas; puente local con la app para lo que usa claves, Flow o confirmación.
- Pruebas: lógica de guion, timeline, reglas, esquema y MCP de punta a punta.

## Pendiente
- Probar con cuentas reales: CLIs, ElevenLabs, Flow (selectores en `src/main/flow/selectores.ts` son supuestos), Graph API de Facebook, YouTube.
- Diálogo con varias voces.
- TikTok e Instagram.

## Decisiones
- Tomada: carpetas locales en vez de Postgres (igual al flujo actual de una carpeta por reel con la CLI).
- Tomada: la IA nunca publica ni marca la etiqueta de IA; solo prepara y el usuario confirma.
- Tomada: Flow solo semiautomático por defecto por riesgo de bloqueo de la cuenta.
- Tomada: en modo suscripción se quita ANTHROPIC_API_KEY / OPENAI_API_KEY del entorno de la CLI para no cobrar por API.
- Descartada: guardar claves en el repo o pasarlas a la IA.
