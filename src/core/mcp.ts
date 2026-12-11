import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
import { HERRAMIENTAS } from './herramientas'

/**
 * Servidor MCP de Mesa Studio (stdio). Claude Code lo encuentra con .mcp.json; Codex con `codex mcp add`.
 * Aquí no hay claves: lo que las necesita se pide a la app abierta.
 */
const servidor = new McpServer(
  { name: 'mesa-studio', version: '0.3.0' },
  {
    instructions:
      'Herramientas para producir reels con Mesa Studio: mesas, guiones, voz, Flow, reglas, exportación y subida. Empieza con estado_app. ' +
      'Nunca pidas claves por chat. Publicar siempre lo confirma el usuario en la app: preparar_subida solo le muestra el resumen. ' +
      'generar_voz gasta créditos del usuario. Flow lo genera el usuario con un clic.'
  }
)

for (const h of HERRAMIENTAS) {
  servidor.registerTool(
    h.nombre,
    { title: h.titulo, description: h.descripcion, inputSchema: h.entrada, annotations: { readOnlyHint: Boolean(h.soloLectura), openWorldHint: false } },
    async (args: Record<string, unknown>) => {
      try {
        const valor = await h.correr(args ?? {})
        return { content: [{ type: 'text' as const, text: typeof valor === 'string' ? valor : JSON.stringify(valor, null, 2) }] }
      } catch (e) {
        return { isError: true, content: [{ type: 'text' as const, text: e instanceof Error ? e.message : String(e) }] }
      }
    }
  )
}

await servidor.connect(new StdioServerTransport())
