---
name: motor
description: Arma un reel vertical en Remotion a partir de la carpeta que exporta Mesa Studio (script.md, timeline.json, words.json, voice.mp3, images/, kit.json). Úsala cuando te pidan montar, editar o renderizar el reel de esta carpeta.
---

# Motor de reels

Esta carpeta es un reel. Mesa Studio dejó aquí todo lo necesario. Tu trabajo es convertirla en un proyecto Remotion y renderizar `out/reel.mp4`.

## Qué hay en la carpeta

| Archivo | Qué es |
|---|---|
| `script.md` | Guion completo: gancho, líneas con hablante, emoción y marcas `[GOLPE]` / `[SALTO]`, escenas y portada. |
| `timeline.json` | Plan de edición: escenas con inicio, movimiento, transición y componente del kit. `tiemposReales: false` significa que los tiempos son estimados. |
| `words.json` | Tiempo de cada palabra de la voz (`palabra`, `inicio`, `fin`). Si existe, manda sobre `timeline.json`. |
| `voice.mp3` | La voz final. |
| `images/NN-*.png` | Imágenes de Flow, numeradas por escena. |
| `music.mp3` | Música (opcional). |
| `clips/` | Videos de apoyo (opcional). |
| `kit.json` | Componentes visuales disponibles para esta página. Cambia de reel a reel. |

Si falta `voice.mp3` o `images/`, para y dile al usuario qué falta. No inventes archivos.

## Pasos

1. **Lee** `script.md`, `timeline.json`, `kit.json` y, si existe, `words.json`.
2. **Proyecto**: si no hay proyecto Remotion aquí, créalo (`npx create-video@latest --blank` o copia el de la página si el usuario lo indica). Formato 1080×1920, 30 fps. Pon los assets en `public/`.
3. **Ancla los cortes a la voz**. Cada escena empieza en la primera palabra de su `ancla`, buscada en `words.json`. Si no la encuentras, usa el tiempo de `timeline.json` y anótalo en `revision.md`. Ninguna imagen queda en pantalla más de 4 s sin movimiento o cambio.
4. **Movimiento y transición**: usa el `motion` y `transition` de cada escena. No repitas el mismo efecto ni la misma transición en dos escenas seguidas. Una imagen, un efecto.
5. **Golpes y saltos**:
   - `golpe`: corte seco con un impacto breve (zoom rápido, flash corto o sacudida leve) justo en la palabra.
   - `salto`: cambio de tiempo o lugar; corte a negro de 6–10 frames o transición marcada.
6. **Kit**: si una escena trae `overlay`, usa el componente con ese nombre de `kit.json`. Si el componente no existe en el proyecto, créalo con los campos que dice `kit.json`. No uses componentes que no estén en la lista.
7. **Gancho**: el texto de `hookText` va grande en los primeros segundos, legible sin sonido.
8. **Subtítulos**: palabra por palabra desde `words.json`, centrados en la zona segura (no en el 15 % de abajo).
9. **Música**: entre 20 % y 25 % de volumen, baja cuando hay voz (`duckMusicUnderVoice`). Sin música si no hay `music.mp3`.
10. **Cierre**: la `endCard.pregunta` en pantalla los últimos 2–3 s.
11. **Revisión antes del render final**: escribe `revision.md` con
    - lista de escenas con su inicio real y efecto,
    - anclas que no encontraste,
    - componentes del kit que creaste,
    - cualquier duda.
    Haz un render de prueba corto o un frame por escena si el usuario lo pide.
12. **Render**: `npx remotion render <Composición> out/reel.mp4`. Mesa Studio busca el video ahí para revisarlo y subirlo.

## Si tienes las herramientas `mesa-studio`

- `leer_reel` te dice qué archivos ya existen (voz, words.json, imágenes, video).
- Si faltan imágenes, usa `prompts_flow` y `flow_llenar_escena` (el usuario da clic en generar).
- Si falta `words.json` pero hay voz, usa `tiempos_desde_audio`.
- Si falta la voz, prepárala en la web de ElevenLabs con `elevenlabs_web_llenar` (el usuario da clic en generar y la descarga cae en `voice.mp3`) o por API con `generar_voz` si él lo pide.
- Antes de montar, `vista_previa` te dice cuántos segundos dura, qué escenas no tienen imagen y si los tiempos son reales o estimados.
- Si el usuario tiene su propio proyecto Remotion, Mesa Studio copia los archivos del reel a `public/mesa/<id del reel>/` dentro de ese proyecto. Usa sus componentes desde ahí y no copies su código al repo de Mesa Studio.
- Si cambias el guion, guárdalo con `guardar_guion` para que se regeneren script.md y timeline.json.
- Al terminar el render, corre `revisar_reglas` y, si el usuario quiere, `preparar_subida`. Él confirma en la app.

## Reglas

- No publiques nada. Subir es trabajo de Mesa Studio y siempre lo confirma el usuario.
- No pidas claves ni contraseñas. Esta skill no las necesita.
- Si el reel usa imágenes o voz hechas con IA, recuerda al usuario en `revision.md` que marque la etiqueta de contenido con IA al publicar.
- Si `kit.json` está vacío, monta solo con imágenes, texto y subtítulos.
