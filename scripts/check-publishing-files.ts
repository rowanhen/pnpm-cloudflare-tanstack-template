import { createHash } from 'node:crypto'
import { readFileSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const publicDir = 'apps/marketing/public'
const routes = 'apps/marketing/src/routes'
const favicon = publicDir + '/favicon.svg'

// Source artwork from create-vite v7.2.4's React template, hashed without surrounding whitespace.
const starterFavicons = new Map([
	['4a748afd443918bb16591c834c401dae33e87861ab5dbad0811c3a3b4a9214fb', 'Vite'],
	['35ef61ed53b323ae94a16a8ec659b3d0af3880698791133f23b084085ab1c2e5', 'React'],
])

const requiredFiles = [
	favicon,
	...[
		'favicon.ico',
		'apple-touch-icon.png',
		'icon-192.png',
		'icon-512.png',
		'site.webmanifest',
		'.well-known/api-catalog',
		'.well-known/ai-catalog.json',
		'.well-known/mcp/server-card.json',
		'.well-known/agent-skills/index.json',
	].map((name) => publicDir + '/' + name),
	routes + '/$locale/index.tsx',
	'tests/unit/agent-discovery.test.ts',
	'tests/unit/api-contract.test.ts',
]

export function publishingFileErrors(root: string): string[] {
	const isFile = (path: string) =>
		statSync(join(root, path), { throwIfNoEntry: false })?.isFile() === true
	const errors = requiredFiles
		.filter((path) => !isFile(path))
		.map((path) => `Missing required file: ${path}`)
	const endpoints = {
		marketing: ['robots.txt', 'llms.txt', 'sitemap.xml', 'og.png'],
		dashboard: ['og.png'],
	}
	for (const [app, names] of Object.entries(endpoints)) {
		for (const name of names) {
			const asset = `apps/${app}/public/${name}`
			const handler = `apps/${app}/src/routes/${name.replace('.', '[.]')}.ts`
			if (!isFile(asset) && !isFile(handler))
				errors.push(`Missing /${name} on ${app}: expected ${asset} or ${handler}`)
		}
	}
	if (isFile(favicon)) {
		const svg = readFileSync(join(root, favicon), 'utf8').trim()
		const starter = starterFavicons.get(createHash('sha256').update(svg).digest('hex'))
		if (starter)
			errors.push(`${favicon}: replace the stock ${starter} logo with the project's favicon`)
	}
	return errors
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
	const errors = publishingFileErrors(fileURLToPath(new URL('..', import.meta.url)))
	for (const error of errors) console.error(error)
	if (errors.length) process.exitCode = 1
}
