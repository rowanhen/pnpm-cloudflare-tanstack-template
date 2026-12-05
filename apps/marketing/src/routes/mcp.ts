import { createFileRoute } from '@tanstack/react-router'
import { proxyApi } from '../lib/proxy.server'
export const Route = createFileRoute('/mcp')({
	server: {
		handlers: { GET: ({ request }) => proxyApi(request), POST: ({ request }) => proxyApi(request) },
	},
})
