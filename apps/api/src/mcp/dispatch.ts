import { readContractResponse } from '@workspace/contracts/client'
import { findOperation } from '@workspace/contracts/http'

export const toolTransport = Symbol('toolTransport')
export type ToolOptions = RequestInit & {
	[toolTransport]?: (path: string, init: RequestInit) => Promise<Response>
}

export async function toolFetch<T>(path: string, options: ToolOptions = {}): Promise<T> {
	const transport = options[toolTransport]
	if (!transport) throw new Error('MCP tool requires a verified connection')
	const operation = findOperation(
		options.method ?? 'GET',
		new URL(path, 'http://localhost').pathname,
	)
	if (!operation) throw new Error('Missing HTTP contract for MCP tool')
	// The generated caller and the response validator use the same OpenAPI operation.
	return (await readContractResponse(operation, await transport(path, options))) as T
}
