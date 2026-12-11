---
name: mesa-studio
description: Maneja Mesa Studio de punta a punta con sus herramientas MCP (mesa-studio): ideas, mesas, reels, guion, imágenes en Flow, voz en ElevenLabs, vista previa, reglas, exportación y subida. Úsala cuando te pidan pensar ideas, crear o avanzar un reel, escribir o ajustar un guion, hacer la voz, sacar imágenes en Flow, ver cómo quedaría, revisar reglas o preparar una subida.
---

# Mesa Studio desde la IA

Tienes las herramientas del servidor MCP `mesa-studio`. Si no las ves, dile al usuario que en Mesa Studio > Accesos > "Que tu IA maneje la app" está el comando para conectarlas. Sin MCP, las mismas acciones existen como comandos: `npm run mesa -- <herramienta> '<json>'` desde la carpeta del repo.

## Antes de empezar

1. Llama `estado_app`. Te dice la carpeta de trabajo, si la app está abierta y qué accesos faltan.
2. Si la app está cerrada, puedes trabajar mesas, guiones, reglas y exportar. Voz, Flow, la IA de la app y las subidas necesitan la app abierta: pide al usuario que la abra (`npm run dev`).
3. Nunca pidas claves, tokens ni contraseñas en el chat. Van en la pantalla Accesos de la app.

## Flujo de un reel

1. **Mesa**: `listar_mesas` y lee el `estilo` y las `reglasExtra` de la mesa. Ahí está la guía de la página; síguela al escribir.
2. **Idea**: si el usuario no trae una, propón de 3 a 5 (título, primera frase de la voz y resumen), o usa `proponer_ideas` para que lo haga la IA de la app. Conversa y ajusta hasta que acepte una. No avances sin su "acepto".
3. **Caso**: `crear_reel` con la idea aceptada. Guarda la `ruta` que devuelve.
4. **Guion**: escríbelo tú y guárdalo con `guardar_guion`, o pide a la app `escribir_guion_con_ia` (usa Claude Code o Codex con la suscripción del usuario, o la API). Para cambios: edítalo tú y vuelve a guardarlo, o usa `ajustar_guion_con_ia`.
   - Cada línea lleva hablante, emoción (etiqueta corta en inglés para ElevenLabs, como `serious` o `whisper`), texto y marca `golpe`, `salto` o `ninguna`.
   - Cada escena lleva un `ancla`: las primeras palabras exactas de la línea donde empieza. Así el video corta en la voz.
   - Usa en `kit` solo componentes que estén en el kit de la mesa.
5. **Imágenes**: `prompts_flow` te da las escenas. `flow_llenar_escena` abre Flow en la app y escribe el prompt; el usuario da clic en generar y la imagen cae en `images/` con el número de la escena. Ve escena por escena y espera a que el usuario te diga que generó. No intentes generar por tu cuenta.
6. **Voz**, dos caminos:
   - Con la suscripción web (sin API): `elevenlabs_web_llenar` abre ElevenLabs en la app y pega el guion. El usuario elige la voz, genera y descarga; queda como `voice.mp3` y la app saca los tiempos sola (clave de ElevenLabs, Whisper o estimado). Espera a que te diga que descargó y confirma con `leer_reel`.
   - Por API: `generar_voz` crea `voice.mp3` y `words.json` de un golpe. Gasta créditos de ElevenLabs del usuario: si no te lo pidió, pregúntale antes.
   - Si la voz se hizo fuera, usa `tiempos_desde_audio` con ese archivo.
7. **Vista previa**: `vista_previa` te dice qué falta (escenas sin imagen, voz, tiempos reales) y, si la app está abierta, se la muestra al usuario con los cortes según la voz.
8. **Recursos**: anota música, clips o efectos con `agregar_recurso` (origen y licencia). Si no sabes la licencia, pon `desconocido` y avisa.
9. **Exportar y armar**: `exportar_para_consola` y luego arma el video con la skill **motor** (`out/reel.mp4`) usando el kit del usuario. Si tiene su propio proyecto Remotion, la app puede copiar los archivos del reel a `public/mesa/<reel>/` de ese proyecto; no copies código de su kit a otro lado.
10. **Reglas**: `revisar_reglas`. Explica al usuario cada error o aviso en palabras simples.
11. **Subida**: `preparar_subida` con `facebook` o `youtube`. La app le muestra al usuario el resumen y él confirma o cancela. Tú no publicas: no hay herramienta para eso. Facebook queda como borrador y YouTube como privado.

## Lo que no haces

- No marcas la etiqueta de IA: la marca el usuario en la app, porque es una declaración suya.
- No publicas, no aceptas términos, no inicias sesión por el usuario.
- No das clic en generar en Flow ni en ElevenLabs: eso gasta del plan del usuario y lo decide él.
- No cambias el estilo ni las reglas de una mesa sin preguntarle.
- No subes guiones reales, claves ni contenido privado a GitHub: el repo es público.
