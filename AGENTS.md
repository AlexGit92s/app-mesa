# Guía para agentes (Codex y otros) en este repo

Este repo es **Mesa Studio**, una app Electron + React para producir reels. Lee `README.md` para el flujo y `CONTEXTO.md` para el estado del proyecto.

## Si el usuario quiere producir un reel

Usa las herramientas MCP `mesa-studio` (este repo trae `.mcp.json`; requiere `npm run build`) y sigue la skill `skills/mesa-studio/SKILL.md`. Sin MCP: `npm run mesa -- <herramienta> '<json>'`. Para armar el video en Remotion, la skill `skills/motor/SKILL.md`.

## Si el usuario pide ayuda para configurar

1. Revisa si existe `.env`. Si no, ofrece copiar `.env.example` a `.env`.
2. Lo más fácil: que abra la app (`npm run dev`) y vea la pantalla **Accesos**. Para escribir guiones con su suscripción necesita Claude Code (`claude`, con sesión Pro/Max) o Codex (`codex login`); las claves de API son opcionales.
3. **Nunca pidas que pegue claves, tokens o contraseñas en el chat.** Que las ponga él en `.env` o en la app.
4. No inicies sesión en Flow, ElevenLabs, Facebook ni YouTube por él, y no des clic en generar en Flow ni en ElevenLabs. La app abre esos permisos y él los acepta.
5. Antes de instalar algo fuera de `npm install` o de cambiar la configuración de su compu (por ejemplo `claude mcp add`), pregúntale.

## Si el usuario pide cambios de código

- `src/main/` proceso principal (IA, voz, ventanas de Flow y ElevenLabs, protocolo mesa://, redes, puente). `src/core/` lógica sin Electron que comparten la app, el MCP y los comandos (`herramientas.ts` define todas las herramientas). `src/renderer/` interfaz. `src/shared/` lógica pura con pruebas.
- Corre `npm run check` después de cambiar algo, y `npm run build && npm test` si tocaste el MCP.
- No comitees `.env`, perfiles de navegador, medios ni guiones reales: el repo es público.
- Publicar en redes siempre pasa por `prepararPublicacion` → confirmación del usuario en la ventana. No agregues herramientas que publiquen o marquen la etiqueta de IA.
- Actualiza `CONTEXTO.md` cuando cambie algo importante.
