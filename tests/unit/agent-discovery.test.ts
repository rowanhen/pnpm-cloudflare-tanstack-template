import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { glob, readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { describe, expect, test, vi } from 'vitest'
import { z } from 'zod'
import { API } from 'typescript/unstable/sync'
import * as ts from 'typescript/unstable/ast'

const root = new URL('../../', import.meta.url)
const publicRoot = new URL('apps/marketing/public/', root)
const text = z.string().trim().min(1)
const links = z.array(z.object({ href: z.httpUrl() })).nonempty()

async function manifest(path: string) {
	const data: unknown = JSON.parse(
		await readFile(new URL('.well-known/' + path, publicRoot), 'utf8'),
	)
	return data
}

describe('public agent discovery', () => {
	test('when the API catalog is published, agents can find the schema, documentation and status', async () => {
		z.object({
			linkset: z
				.array(
					z.object({
						anchor: z.httpUrl(),
						'service-desc': links,
						'service-doc': links,
						status: links,
					}),
				)
				.nonempty(),
		}).parse(await manifest('api-catalog'))
	})

	test('when the MCP server card is published, clients can identify a remote server and endpoint', async () => {
		z.object({
			serverInfo: z.object({ name: text, version: text }),
			transport: z.object({ endpoint: z.union([z.httpUrl(), z.string().regex(/^\/(?!\/)\S+/)]) }),
			capabilities: z.record(z.string(), z.unknown()),
		}).parse(await manifest('mcp/server-card.json'))
	})

	test('when a skill is advertised, its digest matches the published artifact', async () => {
		const indexPath = '/.well-known/agent-skills/index.json'
		const index = z
			.object({
				$schema: z.literal('https://schemas.agentskills.io/discovery/0.2.0/schema.json'),
				skills: z
					.array(
						z.object({
							name: text,
							type: z.enum(['skill-md', 'archive']),
							description: text,
							url: text,
							digest: z.string().regex(/^sha256:[0-9a-f]{64}$/),
						}),
					)
					.nonempty(),
			})
			.parse(await manifest('agent-skills/index.json'))
		const base = new URL(indexPath, 'https://site.example')
		for (const skill of index.skills) {
			const url = new URL(skill.url, base)
			expect(url.origin).toBe(base.origin)
			const bytes = await readFile(new URL('.' + url.pathname, publicRoot))
			expect(skill.digest).toBe('sha256:' + createHash('sha256').update(bytes).digest('hex'))
		}
	})

	test('when the ARD catalog is published, every entry identifies one discoverable resource', async () => {
		const catalog = z
			.object({
				specVersion: text,
				host: z.object({}).passthrough(),
				entries: z
					.array(
						z.object({
							identifier: z.string().regex(/^urn:air:[^:]+:.+$/),
							displayName: text,
							type: z.string().regex(/^[^\s/]+\/[^\s/]+$/),
							url: z.httpUrl().optional(),
							data: z.unknown().optional(),
							representativeQueries: z.array(text).min(2).max(5),
						}),
					)
					.nonempty(),
			})
			.parse(await manifest('ai-catalog.json'))
		expect(new Set(catalog.entries.map((entry) => entry.identifier)).size).toBe(
			catalog.entries.length,
		)
		for (const entry of catalog.entries)
			expect([entry.url, entry.data].filter((value) => value != null)).toHaveLength(1)
	})

	test('when the marketing app declares browser tools, a WebMCP registration or annotated form exists', () => {
		const api = new API({ cwd: fileURLToPath(root) })
		try {
			const config = fileURLToPath(new URL('apps/marketing/tsconfig.json', root))
			const snapshot = api.updateSnapshot({ openProjects: [config] })
			try {
				const project = snapshot.getProject(config)
				if (!project) throw new Error('Could not load the marketing TypeScript project')
				const toolDeclared = (node: ts.Node): boolean => {
					if (
						ts.isCallExpression(node) &&
						ts.isPropertyAccessExpression(node.expression) &&
						node.expression.name.text === 'registerTool' &&
						node.arguments.length > 0 &&
						ts.isPropertyAccessExpression(node.expression.expression) &&
						node.expression.expression.name.text === 'modelContext'
					)
						return true
					if (
						ts.isJsxOpeningElement(node) &&
						ts.isIdentifier(node.tagName) &&
						node.tagName.text === 'form'
					) {
						const names = node.attributes.properties
							.filter(ts.isJsxAttribute)
							.map((attribute) => attribute.name.getText())
						if (names.includes('toolname') && names.includes('tooldescription')) return true
					}
					return !!node.forEachChild((child) => toolDeclared(child) || undefined)
				}
				const src = fileURLToPath(new URL('apps/marketing/src/', root))
				const found = project.program.getSourceFileNames().some((path) => {
					if (!path.startsWith(src) || path.includes('/tests/')) return false
					const file = project.program.getSourceFile(path)
					return file && toolDeclared(file)
				})
				expect(found, 'Expected a WebMCP tool declaration in the marketing app').toBe(true)
			} finally {
				snapshot.dispose()
			}
		} finally {
			api.close()
		}
	})

	test('when the DNS zone is provisioned, it declares an agent discovery service record', async () => {
		const records: string[] = []
		for await (const path of glob('**/*.zone', {
			cwd: fileURLToPath(root),
			exclude: ['**/node_modules/**', '**/.git/**', '**/dist/**', '**/.output/**'],
		})) {
			const zone = await readFile(new URL(path, root), 'utf8')
			records.push(
				...zone
					.replace(/;[^\n]*/g, '')
					.replace(/\(([^)]*)\)/gs, (_, body: string) => body.replace(/\s+/g, ' '))
					.split('\n'),
			)
		}
		expect(
			records.filter(
				(line) =>
					/^\s*_[\w-]+\._agents\b.*\s(?:SVCB|HTTPS)\s+[1-9]\d*\s+\S+/i.test(line) &&
					/\balpn=\S+/i.test(line) &&
					/\b(?:endpoint|port|key\d+)=\S+/i.test(line),
			),
			'Expected a DNS-AID ServiceMode record in a checked-in .zone file',
		).not.toHaveLength(0)
	})
})

type HandlerContext = { params: { locale: string }; request: Request; next: () => Response }
type PageRoute = {
	Route: {
		options: {
			server?: { handlers?: { GET?: (context: HandlerContext) => Response | Promise<Response> } }
		}
	}
}

describe('homepage representations', () => {
	test('when a Markdown client visits the site root, the redirect advertises the catalog and localized homepage', async () => {
		const page = await vi.importActual<PageRoute>(
			fileURLToPath(new URL('apps/marketing/src/routes/index.tsx', root)),
		)
		const get = page.Route.options.server?.handlers?.GET
		assert.ok(get)
		const response = await get({
			params: { locale: 'en' },
			request: new Request('https://site.example/', { headers: { Accept: 'text/markdown' } }),
			next: () => new Response(null, { status: 406 }),
		})
		expect(response.status).toBe(308)
		expect(response.headers.get('Location')).toBe('/en')
		expect(response.headers.get('Link')).toContain('</.well-known/api-catalog>; rel="api-catalog"')
	})

	test('when an agent requests the homepage as Markdown, it receives the homepage content', async () => {
		const page = await vi.importActual<PageRoute>(
			fileURLToPath(new URL('apps/marketing/src/routes/$locale/index.tsx', root)),
		)
		const { GET } = page.Route.options.server?.handlers ?? {}
		assert.ok(GET, 'The localized homepage needs a GET handler for Markdown negotiation')
		const request = new Request('https://site.example/en', { headers: { Accept: 'text/markdown' } })
		const html = () => new Response('<html></html>', { headers: { 'Content-Type': 'text/html' } })
		const response = await GET({ params: { locale: 'en' }, request, next: html })
		expect(response.status).toBe(200)
		expect(response.headers.get('Content-Type')).toMatch(/^text\/markdown\b/i)
		expect(await response.text()).toContain('### Email code sign-in')
		const browser = await GET({
			params: { locale: 'en' },
			request: new Request(request.url),
			next: html,
		})
		expect(browser.headers.get('Content-Type')).toMatch(/^text\/html\b/i)
	})
})
