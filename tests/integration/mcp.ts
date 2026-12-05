import assert from 'node:assert/strict'
import { createHash, randomBytes } from 'node:crypto'

export async function testMcpConnection(base: string, otherSession: string) {
	const dashboard = 'http://localhost:3001'
	const resource = new URL('/mcp', base).href
	const callback = 'https://client.example.test/callback'
	const request = (path: string, init: RequestInit = {}) =>
		fetch(new URL(path, base), { ...init, redirect: 'manual', signal: AbortSignal.timeout(15000) })
	const post = (path: string, body: unknown, headers: Record<string, string> = {}) =>
		request(path, {
			method: 'POST',
			headers: {
				Origin: dashboard,
				'Content-Type': 'application/json',
				Accept: 'application/json',
				...headers,
			},
			body: JSON.stringify(body),
		})
	const json = async (response: Response) => {
		assert.ok(response.ok, `${response.status}: ${response.ok ? '' : await response.text()}`)
		return response.json()
	}
	const unauthorized = await post('/mcp', {})
	assert.equal(unauthorized.status, 401)
	assert.match(unauthorized.headers.get('WWW-Authenticate') ?? '', /oauth-protected-resource/)
	const metadata = await json(await request('/.well-known/oauth-protected-resource/mcp'))
	assert.equal(metadata.resource, resource)
	const issuer = await json(await request('/.well-known/oauth-authorization-server/api/auth'))
	assert.equal(issuer.issuer, new URL('/api/auth', base).href)
	assert.ok(issuer.code_challenge_methods_supported.includes('S256'))
	const { client_id } = await json(
		await post('/api/auth/oauth2/register', {
			client_name: 'Test connector',
			redirect_uris: [callback],
			token_endpoint_auth_method: 'none',
			grant_types: ['authorization_code', 'refresh_token'],
			response_types: ['code'],
			scope: 'workspace offline_access',
		}),
	)
	const verifier = randomBytes(48).toString('base64url')
	const authorizationParams = new URLSearchParams({
		client_id,
		redirect_uri: callback,
		response_type: 'code',
		scope: 'workspace offline_access',
		resource,
		state: 'test-state',
		code_challenge_method: 'S256',
		code_challenge: createHash('sha256').update(verifier).digest('base64url'),
	})
	const authorize = await request('/api/auth/oauth2/authorize?' + authorizationParams, {
		headers: { Accept: 'text/html' },
	})
	const login = new URL(authorize.headers.get('location') ?? (await json(authorize)).url, dashboard)
	assert.equal(login.origin, dashboard)
	assert.equal(login.pathname, '/login')
	const email = 'mcp-user@example.test'
	const sent = await post(
		'/api/auth/email-otp/send-verification-otp',
		{ email, type: 'sign-in' },
		{ 'x-test-inbox': '1' },
	)
	await json(sent)
	const otp = sent.headers.get('x-test-inbox')?.match(/\b\d{6}\b/)?.[0]
	assert.ok(otp)
	const signed = await post('/api/auth/sign-in/email-otp', {
		email,
		otp,
		oauth_query: login.search.slice(1),
	})
	const consent = new URL((await json(signed)).url, dashboard)
	assert.equal(consent.origin, dashboard)
	assert.equal(consent.pathname, '/connect')
	assert.equal((await post('/api/auth/sign-in/email-otp', { email, otp })).ok, false)
	const Cookie = signed.headers
		.getSetCookie()
		.map((v) => v.split(';')[0])
		.join('; ')
	const decision = await json(
		await post(
			'/api/auth/oauth2/consent',
			{ accept: true, oauth_query: consent.search.slice(1) },
			{ Cookie },
		),
	)
	const redirect = new URL(decision.url)
	assert.equal(redirect.origin, new URL(callback).origin)
	assert.equal(redirect.searchParams.get('state'), 'test-state')
	const token = await json(
		await request('/api/auth/oauth2/token', {
			method: 'POST',
			body: new URLSearchParams({
				client_id,
				grant_type: 'authorization_code',
				redirect_uri: callback,
				resource,
				code: redirect.searchParams.get('code') ?? '',
				code_verifier: verifier,
			}),
		}),
	)
	const call = (method: string, params: Record<string, unknown>, version: string) =>
		post(
			'/mcp',
			{ jsonrpc: '2.0', id: 1, method, params },
			{
				Authorization: 'Bearer ' + token.access_token,
				Accept: 'application/json, text/event-stream',
				'MCP-Protocol-Version': version,
				'Mcp-Method': method,
				...(typeof params.name === 'string' ? { 'Mcp-Name': params.name } : {}),
			},
		)
	const rpc = async (method: string, params: Record<string, unknown>) =>
		json(
			await call(
				method,
				{
					...params,
					_meta: {
						'io.modelcontextprotocol/protocolVersion': '2026-07-28',
						'io.modelcontextprotocol/clientCapabilities': {},
					},
				},
				'2026-07-28',
			),
		)
	const legacy = await call(
		'initialize',
		{ protocolVersion: '2025-11-25', capabilities: {}, clientInfo: { name: 'test', version: '1' } },
		'2025-11-25',
	)
	assert.equal(legacy.status, 200)
	assert.match(await legacy.text(), /workspaceAPIServer/)
	const list = await rpc('tools/list', {})
	assert.deepEqual(list.result.tools.map((t: { name: string }) => t.name).sort(), [
		'createTodo',
		'deleteTodo',
		'getTodo',
		'listTodos',
		'updateTodo',
	])
	const title = 'Created through MCP'
	const created = await rpc('tools/call', {
		name: 'createTodo',
		arguments: { bodyParams: { title } },
	})
	assert.equal(created.result.structuredContent?.todo.title, title, JSON.stringify(created))
	const privateTodo = await json(
		await post('/api/todos', { title: 'Another account' }, { Cookie: otherSession }),
	)
	try {
		const denied = await rpc('tools/call', {
			name: 'getTodo',
			arguments: { pathParams: { id: privateTodo.todo.id } },
		})
		assert.equal(denied.result.isError, true)
		assert.equal(JSON.parse(denied.result.content[0].text).code, 'todo_not_found')
	} finally {
		const removed = await request('/api/todos/' + privateTodo.todo.id, {
			method: 'DELETE',
			headers: { Cookie: otherSession, Origin: dashboard },
		})
		assert.ok(removed.ok)
	}

	const own = await json(await request('/api/todos', { headers: { Cookie } }))
	assert.deepEqual(
		own.todos.map((todo: { title: string }) => todo.title),
		[title],
	)
}
