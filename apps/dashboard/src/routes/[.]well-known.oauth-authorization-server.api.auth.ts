import { createFileRoute } from '@tanstack/react-router'
import { proxyApi } from '../lib/proxy.server'
export const Route = createFileRoute('/.well-known/oauth-authorization-server/api/auth')({
	server: { handlers: { GET: ({ request }) => proxyApi(request) } },
})
