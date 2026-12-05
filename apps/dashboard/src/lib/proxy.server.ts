import { authRedirect } from './connection-auth'
import { proxyApi as proxy } from '@workspace/shared/server-proxy'
import { setResponseStatus } from '@tanstack/react-start/server'

export const apiTarget = {
	dev: import.meta.env.DEV,
	localUrl: import.meta.env.VITE_API_URL ?? 'http://localhost:8787',
}

export async function proxyApi(request: Request) {
	let response = await proxy(request, apiTarget)
	// Server-side fetch can mark a browser navigation as CORS, so Better Auth returns a JSON redirect.
	if (
		request.method === 'GET' &&
		new URL(request.url).pathname === '/api/auth/oauth2/authorize' &&
		request.headers.get('accept')?.includes('text/html') &&
		response.ok &&
		response.headers.get('content-type')?.includes('application/json')
	) {
		const location = authRedirect(await response.clone().json())
		if (location) {
			const headers = new Headers(response.headers)
			headers.set('Location', new URL(location, request.url).href)
			headers.delete('Content-Type')
			headers.delete('Content-Length')
			response = new Response(null, { status: 302, headers })
		}
	}
	setResponseStatus(response.status)
	return response
}
