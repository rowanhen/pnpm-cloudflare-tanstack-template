import { describe, expect, test, vi } from 'vitest'
import { proxyApi } from '../proxy.server'

vi.mock('@workspace/shared/server-proxy', () => ({
	proxyApi: () => Response.json({ redirect: true, url: '/login?sig=test' }),
}))
vi.mock('@tanstack/react-start/server', () => ({ setResponseStatus: vi.fn() }))

describe('OAuth authorization navigation', () => {
	test('when a browser opens the authorization endpoint, the dashboard follows the provider redirect', async () => {
		const url = 'https://dashboard.example/api/auth/oauth2/authorize'
		const navigation = await proxyApi(new Request(url, { headers: { Accept: 'text/html' } }))
		expect(navigation.status).toBe(302)
		expect(navigation.headers.get('location')).toBe('https://dashboard.example/login?sig=test')
		const client = await proxyApi(new Request(url, { headers: { Accept: 'application/json' } }))
		expect(client.status).toBe(200)
		expect(await client.json()).toEqual({ redirect: true, url: '/login?sig=test' })
	})
})
