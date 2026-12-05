import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { Plugin } from 'vite'
import manifest from './public/.well-known/ai-catalog.json' with { type: 'json' }

const sourceOrigin = new URL(manifest.host.documentationUrl).origin
const catalogs = new Map([
	['/.well-known/api-catalog', 'application/linkset+json'],
	['/.well-known/ai-catalog.json', 'application/json'],
	['/.well-known/mcp/server-card.json', 'application/json'],
])

async function catalogAt(path: string, origin: URL, api: URL) {
	const contents = await readFile(new URL('./public' + path, import.meta.url), 'utf8')
	if (path === '/.well-known/mcp/server-card.json') {
		const card = JSON.parse(contents)
		card.transport.endpoint = new URL(card.transport.endpoint, api).href
		return JSON.stringify(card)
	}
	return contents
		.replaceAll(sourceOrigin, origin.origin)
		.replaceAll(
			'urn:air:' + new URL(sourceOrigin).hostname + ':',
			'urn:air:' + origin.hostname + ':',
		)
}

export function discoveryAssets(siteUrl: string, apiUrl: string) {
	const origin = new URL(siteUrl)
	const api = new URL(apiUrl)
	if (!['http:', 'https:'].includes(origin.protocol))
		throw new Error('VITE_SITE_URL must use HTTP or HTTPS')
	const devPlugin: Plugin = {
		name: 'agent-discovery-catalogs',
		configureServer(server) {
			server.middlewares.use(async (req, res, next) => {
				const path = req.url?.split('?')[0] ?? ''
				const type = catalogs.get(path)
				if (!type || !['GET', 'HEAD'].includes(req.method ?? '')) return next()
				try {
					const body = await catalogAt(path, origin, api)
					res.setHeader('Content-Type', type)
					if (path.endsWith('ai-catalog.json')) res.setHeader('Access-Control-Allow-Origin', '*')
					res.end(req.method === 'HEAD' ? undefined : body)
				} catch (error) {
					next(error)
				}
			})
		},
	}
	return {
		devPlugin,
		async publish(publicDir: string) {
			for (const path of catalogs.keys())
				await writeFile(join(publicDir, path), await catalogAt(path, origin, api))
		},
	}
}
