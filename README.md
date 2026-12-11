# Mesa Studio

App de escritorio para producir reels con tu **mesa de guiones**: la IA (Claude Code o Codex con tu suscripción, o por API) propone ideas y escribe el guion, Google Flow genera las imágenes, ElevenLabs pone la voz (en su web con tu suscripción, o por API), la app te muestra una vista previa con Remotion, Claude Code arma el video final con la skill **motor**, y la app revisa las reglas antes de subir a Facebook o YouTube.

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

La app abre en la pantalla **Accesos**. Ahí ves qué falta y cómo conseguirlo. Puedes pegar cada clave en la app (se guarda cifrada con el llavero del sistema) o ponerla en un archivo `.env` copiado de `.env.example`.

| Acceso | Para qué | Dónde se consigue |
|---|---|---|
| **Claude Code** (recomendado) | Escribir guiones con tu plan Pro o Max, sin clave | `npm install -g @anthropic-ai/claude-code`, luego corre `claude` y entra con tu cuenta |
| **Codex** | Escribir guiones con tu plan de ChatGPT, sin clave | `npm install -g @openai/codex`, luego `codex login` |
| Claude o GPT por API (opcional) | Lo mismo, pagando por uso | console.anthropic.com / platform.openai.com → API keys |
| **ElevenLabs con tu suscripción** | Voz | Inicias sesión **una vez** en la pestaña Voz (ElevenLabs) de la app. Sin clave. |
| ElevenLabs por API (opcional) | Voz de un clic con tiempos exactos, y tiempos de audios hechos fuera | elevenlabs.io → Profile → API key. El ID de voz sale en Voices. Gasta créditos. |
| Whisper (opcional) | Tiempos por palabra de la voz bajada de la web, gratis y sin internet | Python 3 + ffmpeg, luego `pip install -U openai-whisper` |
| Tu proyecto Remotion (opcional) | Llevar cada reel a tu proyecto con tu kit | La carpeta de tu proyecto (la que tiene `package.json`) |
| Google Flow | Imágenes | Inicias sesión **una vez** dentro del navegador de la app. No se guarda contraseña, solo la sesión en tu equipo. |
| Facebook | Subir reels a tu página | Token de página con `pages_manage_posts` y `pages_read_engagement` (developers.facebook.com). |
| YouTube | Subir Shorts | Cliente OAuth de escritorio en Google Cloud con la YouTube Data API activa. La app abre el permiso y guarda el refresh token. |

Con una sola IA basta. En **Accesos** eliges cuál escribe por defecto y el botón **Probar** confirma que la sesión funciona. En modo suscripción la app llama a `claude -p` o `codex exec` en tu compu y quita `ANTHROPIC_API_KEY` / `OPENAI_API_KEY` del entorno de esa llamada, para que se use tu plan y no la API.

Si usas Claude Code o Codex dentro del repo, pídele "ayúdame a configurar los accesos": leerá `CLAUDE.md` / `AGENTS.md` y te guiará sin pedirte claves por chat.

## Que tu IA maneje la app (MCP)

Claude Code y Codex pueden operar Mesa Studio completa con sus herramientas: proponer ideas, crear reels, escribir y ajustar guiones, llenar escenas en Flow, pegar el guion en ElevenLabs o generar la voz por API, sacar tiempos, abrir la vista previa, anotar licencias, revisar reglas, exportar y preparar subidas.

1. `npm run build` (crea `out/main/mcp.js`).
2. Conecta tu IA una vez. El comando exacto, con tus rutas, está en **Accesos > Que tu IA maneje la app**. Se ve así:
   ```bash
   claude mcp add --scope user mesa-studio -- node /ruta/a/app-mesa/out/main/mcp.js
   codex mcp add mesa-studio -- node /ruta/a/app-mesa/out/main/mcp.js
   ```
   Dentro de este repo, Claude Code ya lo encuentra por `.mcp.json`. Cada reel exportado trae también su `.mcp.json`.
3. Deja **la app abierta**: lo que usa tus claves, tu sesión de Flow o tu confirmación se hace en la app, por un puente local (solo `127.0.0.1`, con un token que guarda en `~/.mesa-studio/`, legible solo por tu usuario). Las claves nunca pasan por la IA.
4. Pídele cosas como "crea un reel en la mesa de misterio con esta idea, escribe el guion y genera la voz".

Herramientas: `estado_app`, `listar_mesas`, `guardar_mesa`, `importar_kit`, `listar_reels`, `proponer_ideas`, `crear_reel`, `leer_reel`, `guardar_guion`, `escribir_guion_con_ia`, `ajustar_guion_con_ia`, `prompts_flow`, `flow_llenar_escena`, `elevenlabs_web_llenar`, `generar_voz`, `tiempos_desde_audio`, `vista_previa`, `agregar_recurso`, `revisar_reglas`, `exportar_para_consola`, `preparar_subida`.

Lo que la IA **no** puede: publicar, marcar la etiqueta de IA por ti, ni dar clic en generar en Flow o en ElevenLabs. `preparar_subida` solo te abre el resumen en la app y tú confirmas o cancelas.

Sin MCP, las mismas herramientas funcionan como comandos:

```bash
npm run mesa -- ayuda
npm run mesa -- crear_reel '{"mesaId":"ejemplo-historias","idea":"Una carta que llegó 20 años tarde"}'
```

La skill `skills/mesa-studio/SKILL.md` le explica a la IA el flujo completo.

## Cómo se usa

La forma más corta es **Reel guiado**, que va de la idea a la vista previa:

1. **Idea**: la IA propone de 3 a 5 ideas. Las comentas ("la 2 pero más corta", "otra cosa de hospitales") hasta que una te guste y le das a **Acepto esta**.
2. **Guion**: la IA escribe el guion con emociones, [GOLPE], [SALTO] y escenas. Lo ajustas con un mensaje o a mano.
3. **Imágenes**: te lleva a Flow; la app escribe el prompt de cada escena, tú generas y descargas. Cada descarga cae en `images/` con el número de su escena.
4. **Voz**: te lleva a ElevenLabs con tu sesión y pega el guion; tú eliges la voz, generas y descargas. La descarga queda como `voice.mp3` (si ya había una, se guarda una copia) y los tiempos de cada palabra salen solos. O por API, de un clic.
5. **Vista previa**: un reproductor de Remotion con tus imágenes y tu voz. Cada imagen entra cuando la voz dice su frase, [GOLPE] es un destello con zoom y [SALTO] un corte a negro. Abajo van los subtítulos, arriba el gancho y al final la pregunta.

Las pestañas sueltas (Mesas, Guion, Imágenes, Voz, Vista previa, Revisar y subir) siguen ahí para trabajar paso por paso:

- **Mesas**: una mesa por página (estilo, reglas propias, voz, duración y kit de componentes). El kit se puede importar desde un proyecto Remotion; cambia cuando tu CLI crea componentes nuevos, así que vuelve a importarlo cuando haga falta.
- **Exportar para consola**: deja en la carpeta del reel `script.md`, `timeline.json`, `kit.json`, las skills `motor` y `mesa-studio`, `.mcp.json` y un `CLAUDE.md`. Abre Claude Code en esa carpeta y pídele "arma el reel" con tu kit; renderiza `out/reel.mp4`.
- **Revisar y subir**: corre el chequeo de reglas, marca la etiqueta de IA y confirma. Facebook sube como **borrador** y YouTube como **privado**; tú lo publicas desde la plataforma.

Cada reel vive en `~/MesaStudio/<mesa>/<reel>/`, una carpeta por reel, igual que tu flujo actual con la CLI.

## Vista previa y tu proyecto Remotion

La vista previa usa `@remotion/player` con una composición básica incluida (`src/renderer/src/vista/ComposicionReel.tsx`). No es tu kit: es para ver ritmo, cortes e imágenes antes de armar el video.

Si ya tienes un proyecto Remotion con tu kit, pon su carpeta en **Accesos > Tu proyecto Remotion**. En la vista previa aparecen dos botones:

- **Llevar a mi proyecto Remotion**: copia voz, imágenes, `words.json` y `timeline.json` a `public/mesa/<reel>/` de tu proyecto. No toca tus componentes.
- **Abrir Remotion Studio**: corre `npx --no-install remotion studio` en tu proyecto (usa el Remotion que ya tienes; no descarga nada).

La app sirve las imágenes y la voz a la vista previa por `mesa://`, que solo entrega imágenes y audio de tu carpeta de trabajo y solo a la ventana de la app (Flow y ElevenLabs no lo ven).

**Licencia de Remotion**: Remotion no es software libre puro. Es gratis para personas, equipos de hasta 3 personas y organizaciones sin fines de lucro; las empresas más grandes necesitan una licencia de empresa. Revisa https://www.remotion.dev/license antes de usarlo en un negocio.

## ElevenLabs en la web: riesgo y tiempos

La pestaña **Voz (ElevenLabs)** abre la web de ElevenLabs con tu sesión, en un perfil guardado solo en tu compu (`persist:elevenlabs`). La app solo pega el guion; elegir la voz, generar (que gasta caracteres de tu plan) y descargar lo haces tú.

- Si la app no encuentra la caja de texto, usa **Copiar guion** y pega con Ctrl+V. Los selectores están en `src/main/eleven/selectores.ts`.
- **Abrir fuera** copia el guion y abre ElevenLabs en tu navegador normal. Si descargas allá, usa "Sacar tiempos" con ese archivo.
- La descarga de la web no trae tiempos por palabra. La app los saca con tu clave de ElevenLabs si la pusiste (Speech to Text), si no con **Whisper** en tu compu, y si no hay ninguno los estima y te avisa: los cortes caerán menos justos.
- Revisa que tu plan de ElevenLabs permita el uso comercial de la voz.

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

Stack: Electron, React, TypeScript, zod, MCP, Remotion Player. Sin base de datos: todo en JSON y carpetas. `src/core/` es lógica sin Electron que comparten la app, el servidor MCP y los comandos.

Pendiente: diálogo con varias voces en la web de ElevenLabs, TikTok e Instagram.

## Licencia

El código de Mesa Studio es MIT. Remotion (vista previa) tiene su propia licencia, ver arriba.
