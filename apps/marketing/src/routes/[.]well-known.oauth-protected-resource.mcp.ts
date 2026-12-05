import { createFileRoute } from '@tanstack/react-router'
import { proxyApi } from '../lib/proxy.server'
export const Route = createFileRoute('/.well-known/oauth-protected-resource/mcp')({
	server: { handlers: { GET: ({ request }) => proxyApi(request) } },
})
