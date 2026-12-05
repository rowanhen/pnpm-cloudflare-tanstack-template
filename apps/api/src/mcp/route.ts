import { requireMcpAuth } from '@better-auth/mcp'
import { createMcpHandler } from '@modelcontextprotocol/server'
import { Hono, type Context } from 'hono'
import { eq } from 'drizzle-orm'
import { users } from '@workspace/data/identity'
import { database } from '@workspace/data/client'
import contract from '@workspace/contracts/openapi.json'
import { createAuth, mcpResource, workspaceScope } from '../auth'
import type { ApiBindings } from '../contract/handler'
import generatedApi from '../generated/routes'
import { createMcpServer } from './generated/server'
import { toolTransport, type ToolOptions } from './dispatch'

export function remoteMcp(c: Context<ApiBindings>) {
	const resource = mcpResource(c.env)
	return requireMcpAuth(
		createAuth(c.env),
		async (request, claims) => {
			if (!claims.sub) return new Response(null, { status: 403 })
			const db = database(c.env.DB)
			const user = await db.query.users.findFirst({ where: eq(users.id, claims.sub) })
			if (!user) return new Response(null, { status: 403 })
			const api = new Hono<ApiBindings>()
			api.use(async (ctx, next) => {
				ctx.set('mcpUser', user)
				await next()
			})
			api.route('/', generatedApi)
			const options: ToolOptions = {
				signal: request.signal,
				[toolTransport]: async (path, init) => {
					const headers = new Headers(init?.headers)
					headers.set('Origin', new URL(c.env.DASHBOARD_URL).origin)
					return api.request(path, { ...init, headers }, c.env)
				},
			}
			return createMcpHandler(() => {
				const { server } = createMcpServer(options)
				const uri = new URL('/openapi.json', c.env.SITE_URL).href
				server.registerResource('API contract', uri, { mimeType: 'application/json' }, () => ({
					contents: [{ uri, mimeType: 'application/json', text: JSON.stringify(contract) }],
				}))
				return server
			}).fetch(request)
		},
		{ resource, requiredScopes: [workspaceScope] },
	)(c.req.raw)
}
