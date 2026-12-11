/**
 * TODO lo que depende de la pantalla de Google Flow vive aquí.
 * Flow no tiene API pública y Google cambia su interfaz: cuando algo deje de funcionar,
 * abre Flow en la pestaña de la app, haz clic derecho > Inspeccionar (Ctrl+Shift+I en la vista de Flow)
 * y actualiza estas listas. Se prueban en orden; gana el primero que exista y esté visible.
 */
export const SELECTORES = {
  /** Caja donde se escribe el prompt. */
  cajaPrompt: [
    'textarea[placeholder*="prompt" i]',
    'textarea[aria-label*="prompt" i]',
    'textarea[placeholder*="crear" i]',
    'textarea[placeholder*="create" i]',
    'div[contenteditable="true"][role="textbox"]',
    'textarea'
  ],
  /** Botón de generar (solo se usa en modo automático). */
  botonGenerar: [
    'button[aria-label*="Generar" i]',
    'button[aria-label*="Generate" i]',
    'button[aria-label*="Crear" i]',
    'button[aria-label*="Create" i]',
    'button[type="submit"]'
  ],
  /** Texto en pantalla que indica que Flow sigue generando. */
  textoGenerando: ['Generando', 'Generating']
} as const

/** Código que se inyecta en la página de Flow para escribir el prompt como si lo tecleara una persona. */
export function scriptLlenar(texto: string): string {
  return `(() => {
    const visibles = (sel) => [...document.querySelectorAll(sel)].filter((el) => el.offsetParent !== null);
    const candidatos = ${JSON.stringify(SELECTORES.cajaPrompt)};
    let el = null;
    for (const s of candidatos) { const v = visibles(s); if (v.length) { el = v[v.length - 1]; break; } }
    if (!el) return { ok: false, motivo: 'No encontré la caja del prompt. Actualiza SELECTORES.cajaPrompt.' };
    el.focus();
    const texto = ${JSON.stringify(texto)};
    if (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT') {
      const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
      Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, texto);
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    } else {
      el.textContent = texto;
      el.dispatchEvent(new InputEvent('input', { bubbles: true, data: texto }));
    }
    return { ok: true };
  })()`
}

export function scriptGenerar(): string {
  return `(() => {
    const candidatos = ${JSON.stringify(SELECTORES.botonGenerar)};
    for (const s of candidatos) {
      const b = [...document.querySelectorAll(s)].filter((el) => el.offsetParent !== null && !el.disabled);
      if (b.length) { b[b.length - 1].click(); return { ok: true }; }
    }
    return { ok: false, motivo: 'No encontré el botón de generar. Actualiza SELECTORES.botonGenerar.' };
  })()`
}

export function scriptSigueGenerando(): string {
  return `(() => ${JSON.stringify(SELECTORES.textoGenerando)}.some((t) => document.body.innerText.includes(t)))()`
}
