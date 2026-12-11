/** Llama al proceso principal y lanza el error como excepción con el mensaje en español. */
export async function llamar<T>(canal: string, ...args: unknown[]): Promise<T> {
  const r = await window.mesa.llamar<T>(canal, ...args)
  if (!r.ok) throw new Error(r.error)
  return r.valor
}
