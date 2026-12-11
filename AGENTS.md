# Guía para agentes (Codex y otros) en este repo

Este repo es **Mesa Studio**, una app Electron + React para producir reels. Lee `README.md` para el flujo completo.

## Si el usuario pide ayuda para configurar

1. Revisa si existe `.env`. Si no, ofrece copiar `.env.example` a `.env`.
2. Dile qué accesos faltan y cómo conseguirlos (tabla del README). Lo más fácil es que abra la app (`npm run dev`) y vea la pantalla **Accesos**.
3. **Nunca pidas que pegue claves, tokens o contraseñas en el chat.** Que las ponga él en `.env` o en la app.
4. No inicies sesión en Flow, Facebook ni YouTube por él. La app abre esos permisos y él los acepta.
5. Antes de instalar algo fuera de `npm install`, pregúntale.

## Si el usuario pide cambios de código

- `src/main/` proceso principal (IA, voz, Flow, redes, archivos). `src/renderer/` interfaz. `src/shared/` lógica pura con pruebas.
- Corre `npm run check` después de cambiar algo.
- No comitees `.env`, perfiles de navegador, medios ni guiones reales: el repo es público.
- Publicar en redes siempre pasa por `prepararPublicacion` → confirmación del usuario. No lo saltes.

## Si estás dentro de la carpeta de un reel

Usa la skill `motor` (`.claude/skills/motor/SKILL.md`).
