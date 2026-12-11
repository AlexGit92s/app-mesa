# Mesa Studio

App de escritorio para producir reels con tu **mesa de guiones**: la IA (Claude Code o Codex con tu suscripción, o por API) escribe el guion, ElevenLabs pone la voz, Google Flow genera las imágenes, Claude Code arma el video en Remotion con la skill **motor**, y la app revisa las reglas antes de subir a Facebook o YouTube.

Todo corre en tu computadora. Las claves y las sesiones se quedan en tu equipo, nunca en este repo.

## Instalar

Necesitas **Node 22 o más nuevo** y git.

```bash
git clone https://github.com/AlexGit92s/app-mesa.git
cd app-mesa
npm install
npm run dev
```

Para crear un instalador: `npm run dist` (queda en `release/`).

## Primer arranque: accesos

La app abre en la pantalla **1 · Accesos**. Ahí ves qué falta y cómo conseguirlo. Puedes pegar cada clave en la app (se guarda cifrada con el llavero del sistema) o ponerla en un archivo `.env` copiado de `.env.example`.

| Acceso | Para qué | Dónde se consigue |
|---|---|---|
| **Claude Code** (recomendado) | Escribir guiones con tu plan Pro o Max, sin clave | `npm install -g @anthropic-ai/claude-code`, luego corre `claude` y entra con tu cuenta |
| **Codex** | Escribir guiones con tu plan de ChatGPT, sin clave | `npm install -g @openai/codex`, luego `codex login` |
| Claude o GPT por API (opcional) | Lo mismo, pagando por uso | console.anthropic.com / platform.openai.com → API keys |
| ElevenLabs | Voz con tiempos por palabra | elevenlabs.io → Profile → API key. El ID de voz sale en Voices. |
| Google Flow | Imágenes | Inicias sesión **una vez** dentro del navegador de la app. No se guarda contraseña, solo la sesión en tu equipo. |
| Facebook | Subir reels a tu página | Token de página con `pages_manage_posts` y `pages_read_engagement` (developers.facebook.com). |
| YouTube | Subir Shorts | Cliente OAuth de escritorio en Google Cloud con la YouTube Data API activa. La app abre el permiso y guarda el refresh token. |

Con una sola IA basta. En **Accesos** eliges cuál escribe por defecto y el botón **Probar** confirma que la sesión funciona. En modo suscripción la app llama a `claude -p` o `codex exec` en tu compu y quita `ANTHROPIC_API_KEY` / `OPENAI_API_KEY` del entorno de esa llamada, para que se use tu plan y no la API.

Si usas Claude Code o Codex dentro del repo, pídele "ayúdame a configurar los accesos": leerá `CLAUDE.md` / `AGENTS.md` y te guiará sin pedirte claves por chat.

## Que tu IA maneje la app (MCP)

Claude Code y Codex pueden operar Mesa Studio completa con sus herramientas: crear reels, escribir y ajustar guiones, generar la voz, llenar escenas en Flow, anotar licencias, revisar reglas, exportar y preparar subidas.

1. `npm run build` (crea `out/main/mcp.js`).
2. Conecta tu IA una vez. El comando exacto, con tus rutas, está en **Accesos > Que tu IA maneje la app**. Se ve así:
   ```bash
   claude mcp add --scope user mesa-studio -- node /ruta/a/app-mesa/out/main/mcp.js
   codex mcp add mesa-studio -- node /ruta/a/app-mesa/out/main/mcp.js
   ```
   Dentro de este repo, Claude Code ya lo encuentra por `.mcp.json`. Cada reel exportado trae también su `.mcp.json`.
3. Deja **la app abierta**: lo que usa tus claves, tu sesión de Flow o tu confirmación se hace en la app, por un puente local (solo `127.0.0.1`, con un token que guarda en `~/.mesa-studio/`, legible solo por tu usuario). Las claves nunca pasan por la IA.
4. Pídele cosas como "crea un reel en la mesa de misterio con esta idea, escribe el guion y genera la voz".

Herramientas: `estado_app`, `listar_mesas`, `guardar_mesa`, `importar_kit`, `listar_reels`, `crear_reel`, `leer_reel`, `guardar_guion`, `escribir_guion_con_ia`, `ajustar_guion_con_ia`, `generar_voz`, `tiempos_desde_audio`, `prompts_flow`, `flow_llenar_escena`, `agregar_recurso`, `revisar_reglas`, `exportar_para_consola`, `preparar_subida`.

Lo que la IA **no** puede: publicar, marcar la etiqueta de IA por ti ni dar clic en generar en Flow. `preparar_subida` solo te abre el resumen en la app y tú confirmas o cancelas.

Sin MCP, las mismas herramientas funcionan como comandos:

```bash
npm run mesa -- ayuda
npm run mesa -- crear_reel '{"mesaId":"ejemplo-historias","idea":"Una carta que llegó 20 años tarde"}'
```

La skill `skills/mesa-studio/SKILL.md` le explica a la IA el flujo completo.

## Cómo se usa

1. **Mesas**: crea una mesa por página (estilo, reglas propias, voz, duración y kit de componentes). El kit se puede importar desde un proyecto Remotion; cambia cuando tu CLI crea componentes nuevos, así que vuelve a importarlo cuando haga falta.
2. **Guion y voz**: escribe la idea, elige quién escribe (Claude Code, Codex o API), revisa y ajusta el guion. Genera la voz con ElevenLabs; la app guarda `voice.mp3` y `words.json`.
3. **Flow**: el navegador integrado abre Flow con tu sesión. Por cada escena la app llena el prompt y tú das clic en generar. Las descargas caen solas en `images/` con el número de la escena.
4. **Exportar para consola**: deja en la carpeta del reel `script.md`, `timeline.json`, `kit.json`, las skills `motor` y `mesa-studio`, `.mcp.json` y un `CLAUDE.md`. Abre Claude Code en esa carpeta y pídele "arma el reel"; renderiza `out/reel.mp4`.
5. **Revisar y subir**: corre el chequeo de reglas, marca la etiqueta de IA y confirma. Facebook sube como **borrador** y YouTube como **privado**; tú lo publicas desde la plataforma.

Cada reel vive en `~/MesaStudio/<mesa>/<reel>/`, una carpeta por reel, igual que tu flujo actual con la CLI.

## Google Flow: riesgo y modos

Flow no tiene API pública. La app lo controla desde un navegador integrado con tu sesión.

- **Modo semiautomático (por defecto)**: la app llena el prompt y tú das clic. Es lo más seguro.
- **Modo copiar**: si la página cambia y la app no encuentra la caja de texto, copia el prompt y abre Flow en tu navegador normal.
- **Modo lote (apagado por defecto)**: genera varias escenas con pausas al azar. Úsalo con cuidado: **Google puede limitar o bloquear la cuenta si detecta automatización**. Mejor con una cuenta que no sea la principal.

Los selectores de Flow están en `src/main/flow/selectores.ts`. Si Google cambia la página, se ajustan ahí. El botón "Inspeccionar" abre las herramientas de desarrollador sobre Flow.

## Chequeo de reglas

Antes de subir, la app revisa (`rules/reglas.json`, editable):

- **Etiqueta de IA**: si el reel usa imágenes o voz de IA, no deja subir hasta que confirmes que marcaste la etiqueta de contenido con IA (Facebook "Información de IA", YouTube "contenido alterado o sintético").
- **Licencias**: cada música, clip o imagen que no sea tuya ni de IA necesita licencia anotada. Origen desconocido bloquea la subida.
- Duración, gancho, número de hashtags, largo del texto, cebo de interacción ("comenta SI…") y datos personales.
- Las reglas propias de cada mesa aparecen como lista para revisar a mano.

Puedes poner tu propio `reglas.json` en la carpeta de trabajo y manda sobre el de la app.

## Seguridad

- `.env`, sesiones, perfiles del navegador y medios están en `.gitignore`. No los subas.
- Las claves se guardan cifradas con `safeStorage` de Electron y la ventana solo ve los últimos 4 caracteres.
- Nada se publica sin que confirmes en la app. Una confirmación vale una sola vez y caduca a los 10 minutos. Ninguna herramienta de IA puede confirmar.
- El puente con la IA solo escucha en tu propia compu (`127.0.0.1`) y exige un token nuevo cada vez que abres la app. Las herramientas solo tocan carpetas de reel dentro de tu carpeta de trabajo.
- Los ejemplos del repo son genéricos. Tu prompt maestro y tus guiones reales van en tu carpeta de trabajo, no aquí.

## Desarrollo

```bash
npm run check   # tipos + pruebas
npm run build   # después de compilar, npm test también prueba el servidor MCP de punta a punta
```

Stack: Electron, React, TypeScript, zod, MCP. Sin base de datos: todo en JSON y carpetas. `src/core/` es lógica sin Electron que comparten la app, el servidor MCP y los comandos.

Pendiente: diálogo con varias voces, TikTok e Instagram.

## Licencia

MIT
