import { HERRAMIENTAS, correrHerramienta } from './herramientas'

/**
 * Línea de comandos con las mismas herramientas que el MCP.
 *   npm run mesa -- listar_mesas
 *   npm run mesa -- crear_reel '{"mesaId":"...","idea":"..."}'
 *   npm run mesa -- ayuda
 */
const [nombre, json] = process.argv.slice(2)

if (!nombre || nombre === 'ayuda' || nombre === '--help') {
  console.log('Uso: npm run mesa -- <herramienta> [\'{"json":"con los datos"}\']\n')
  for (const h of HERRAMIENTAS) console.log(`  ${h.nombre.padEnd(24)} ${h.descripcion}`)
  process.exit(0)
}

try {
  const args = json ? JSON.parse(json) : {}
  const valor = await correrHerramienta(nombre, args)
  console.log(typeof valor === 'string' ? valor : JSON.stringify(valor, null, 2))
} catch (e) {
  console.error(e instanceof Error ? e.message : String(e))
  process.exit(1)
}
