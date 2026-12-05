import { createFileRoute } from '@tanstack/react-router'
import card from '../../public/.well-known/mcp/server-card.json'

export const Route = createFileRoute('/mcp_/server-card')({
	server: {
		handlers: {
			GET: () =>
				Response.json(
					{
						$schema: 'https://static.modelcontextprotocol.io/schemas/v1/server-card.schema.json',
						...card.serverInfo,
						description: 'Connect your workspace to manage your todos and read the API contract.',
						remotes: [
							{
								type: card.transport.type,
								url: new URL(
									card.transport.endpoint,
									import.meta.env.VITE_API_URL ?? 'http://localhost:8787',
								).href,
							},
						],
					},
					{
						headers: {
							'Content-Type': 'application/mcp-server-card+json',
							'Access-Control-Allow-Origin': '*',
						},
					},
				),
		},
	},
})
