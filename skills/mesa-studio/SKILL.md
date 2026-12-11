---
name: mesa-studio
description: Maneja Mesa Studio de punta a punta con sus herramientas MCP (mesa-studio): mesas, reels, guion, voz, Flow, reglas, exportación y subida. Úsala cuando te pidan crear o avanzar un reel, escribir o ajustar un guion, generar la voz, sacar imágenes en Flow, revisar reglas o preparar una subida.
---

# Mesa Studio desde la IA

Tienes las herramientas del servidor MCP `mesa-studio`. Si no las ves, dile al usuario que en Mesa Studio > Accesos > "Que tu IA maneje la app" está el comando para conectarlas. Sin MCP, las mismas acciones existen como comandos: `npm run mesa -- <herramienta> '<json>'` desde la carpeta del repo.

## Antes de empezar

1. Llama `estado_app`. Te dice la carpeta de trabajo, si la app está abierta y qué accesos faltan.
2. Si la app está cerrada, puedes trabajar mesas, guiones, reglas y exportar. Voz, Flow, la IA de la app y las subidas necesitan la app abierta: pide al usuario que la abra (`npm run dev`).
3. Nunca pidas claves, tokens ni contraseñas en el chat. Van en la pantalla Accesos de la app.

## Flujo de un reel

1. **Mesa**: `listar_mesas` y lee el `estilo` y las `reglasExtra` de la mesa. Ahí está la guía de la página; síguela al escribir.
2. **Caso**: `crear_reel` con la idea. Guarda la `ruta` que devuelve.
3. **Guion**: escríbelo tú y guárdalo con `guardar_guion`, o pide a la app `escribir_guion_con_ia` (usa Claude Code o Codex con la suscripción del usuario, o la API). Para cambios: edítalo tú y vuelve a guardarlo, o usa `ajustar_guion_con_ia`.
   - Cada línea lleva hablante, emoción (etiqueta corta en inglés para ElevenLabs, como `serious` o `whisper`), texto y marca `golpe`, `salto` o `ninguna`.
   - Cada escena lleva un `ancla`: las primeras palabras exactas de la línea donde empieza. Así el video corta en la voz.
   - Usa en `kit` solo componentes que estén en el kit de la mesa.
4. **Voz**: `generar_voz` crea `voice.mp3` y `words.json`. Gasta créditos de ElevenLabs del usuario: si no te lo pidió, pregúntale antes. Si la voz se hizo fuera, usa `tiempos_desde_audio`.
5. **Imágenes**: `prompts_flow` te da las escenas. `flow_llenar_escena` abre Flow en la app y escribe el prompt; el usuario da clic en generar y la imagen cae en `images/`. Ve escena por escena y espera a que el usuario te diga que generó. No intentes generar por tu cuenta.
6. **Recursos**: anota música, clips o efectos con `agregar_recurso` (origen y licencia). Si no sabes la licencia, pon `desconocido` y avisa.
7. **Exportar y armar**: `exportar_para_consola` y luego arma el video con la skill **motor** (`out/reel.mp4`).
8. **Reglas**: `revisar_reglas`. Explica al usuario cada error o aviso en palabras simples.
9. **Subida**: `preparar_subida` con `facebook` o `youtube`. La app le muestra al usuario el resumen y él confirma o cancela. Tú no publicas: no hay herramienta para eso. Facebook queda como borrador y YouTube como privado.

## Lo que no haces

- No marcas la etiqueta de IA: la marca el usuario en la app, porque es una declaración suya.
- No publicas, no aceptas términos, no inicias sesión por el usuario.
- No cambias el estilo ni las reglas de una mesa sin preguntarle.
- No subes guiones reales, claves ni contenido privado a GitHub: el repo es público.
