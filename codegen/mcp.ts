import { readFile, writeFile } from 'node:fs/promises'

// Orval emits a process entry point. Workers construct a server inside each authenticated request.
export async function exportMcpFactory(paths: unknown) {
	if (!Array.isArray(paths)) throw new Error('Expected generated MCP paths')
	const server = paths.find((path) => typeof path === 'string' && path.endsWith('/server.ts'))
	if (!server) throw new Error('Missing Orval MCP server')
	const source = await readFile(server, 'utf8')
	const entry = /import \{ serveStdio \} from ['"]@modelcontextprotocol\/server\/stdio['"];?/
	const start = /serveStdio\(\(\) => createMcpServer\(\).server\);?/
	if (!entry.test(source) || !start.test(source)) throw new Error('Unexpected Orval MCP bootstrap')
	await writeFile(server, source.replace(entry, '').replace(start, 'export { createMcpServer }'))
}
