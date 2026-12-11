/**
 * Todo lo que depende de la pantalla web de ElevenLabs vive aquí.
 * ElevenLabs cambia su interfaz: si "Pegar guion" deja de funcionar, abre la pestaña ElevenLabs,
 * pulsa Inspeccionar y actualiza esta lista. Se prueban en orden; gana el primero que exista y esté visible.
 */
export const SELECTORES_ELEVEN = {
  /** Caja donde va el texto que se convierte en voz. */
  cajaTexto: [
    'textarea[data-testid*="tts" i]',
    'textarea[aria-label*="text" i]',
    'textarea[placeholder*="type" i]',
    'textarea[placeholder*="escrib" i]',
    'div.ProseMirror[contenteditable="true"]',
    '[contenteditable="true"][role="textbox"]',
    '[contenteditable="true"]',
    'textarea'
  ]
} as const

/** Busca la caja de texto, la enfoca y selecciona lo que tenga, para que el texto pegado lo reemplace. */
export function scriptEnfocarCaja(): string {
  return `(() => {
    const visibles = (sel) => [...document.querySelectorAll(sel)].filter((el) => el.offsetParent !== null);
    const candidatos = ${JSON.stringify(SELECTORES_ELEVEN.cajaTexto)};
    let el = null;
    for (const s of candidatos) { const v = visibles(s); if (v.length) { el = v[0]; break; } }
    if (!el) return { ok: false, motivo: 'No encontré la caja de texto de ElevenLabs. Abre la página de texto a voz o actualiza SELECTORES_ELEVEN.' };
    el.scrollIntoView({ block: 'center' });
    el.focus();
    if (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT') { el.select(); }
    else { const r = document.createRange(); r.selectNodeContents(el); const s = window.getSelection(); s.removeAllRanges(); s.addRange(r); }
    return { ok: true };
  })()`
}

/** Cuántos caracteres tiene ahora la caja, para comprobar que el texto entró. */
export function scriptLargoCaja(): string {
  return `(() => {
    const el = document.activeElement;
    if (!el) return 0;
    return (el.value ?? el.innerText ?? '').length;
  })()`
}
