import { createFileRoute } from '@tanstack/react-router'
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js'
import contract from '@workspace/contracts/openapi.json'
import card from '../../public/.well-known/mcp/server-card.json'

export const Route = createFileRoute('/mcp')({
	server: {
		handlers: {
			POST: async ({ request }) => {
				const origin = new URL(request.url).origin
				const caller = request.headers.get('Origin')
				if (caller && caller !== origin) return new Response('Forbidden', { status: 403 })
				const server = new McpServer(card.serverInfo)
				server.registerResource(
					'API contract',
					new URL('/openapi.json', origin).href,
					{
						mimeType: 'application/json',
						description: contract.info.description,
					},
					(uri) => ({
						contents: [
							{ uri: uri.href, mimeType: 'application/json', text: JSON.stringify(contract) },
						],
					}),
				)
				const transport = new WebStandardStreamableHTTPServerTransport({
					sessionIdGenerator: undefined,
					enableJsonResponse: true,
				})
				try {
					await server.connect(transport)
					return await transport.handleRequest(request)
				} finally {
					await server.close()
				}
			},
			GET: () => new Response(null, { status: 405, headers: { Allow: 'POST' } }),
		},
	},
})
