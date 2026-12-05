import { decodeResponse, findOperation } from './http'

export class ApiError<T = unknown> extends Error {
	constructor(
		readonly response: T,
		readonly status: number,
		message: string,
	) {
		super(message)
	}
}
export class TransportError extends Error {}
export class ContractViolation extends Error {}
export type ErrorType<T> = ApiError<T> | TransportError | ContractViolation

export async function readContractResponse(
	operation: NonNullable<ReturnType<typeof findOperation>>,
	response: Response,
) {
	let data: unknown
	try {
		const empty = operation.emptyStatuses.includes(response.status)
		const binary = operation.binaryStatuses.includes(response.status)
		if (!empty && !binary && !response.headers.get('content-type')?.includes('application/json'))
			throw new Error('Expected a JSON response')
		const body: unknown = empty ? undefined : binary ? await response.blob() : await response.json()

		data = decodeResponse(operation, response.status, body)
	} catch (cause) {
		throw new ContractViolation('The API response does not match its contract', { cause })
	}
	return { data, status: response.status, headers: response.headers }
}

export function createContractFetch(
	transport: (url: string, options?: RequestInit) => Promise<Response>,
	onUnauthorized?: () => void,
) {
	return async function contractFetch<T>(
		url: string,
		options: RequestInit = {},
		metadata?: { errorResponses: readonly { status: number; contentType: string }[] },
	): Promise<T> {
		const operation = findOperation(
			options.method ?? 'GET',
			new URL(url, 'http://localhost').pathname,
		)
		if (!operation) throw new ContractViolation('No contract for this request')
		let response: Response
		try {
			const init = { ...options, credentials: 'same-origin' as const }
			response = await transport(url, init)
		} catch (cause) {
			throw new TransportError('Unable to reach the API', { cause })
		}
		const envelope = await readContractResponse(operation, response)
		const { data } = envelope
		if (!response.ok) {
			if (!metadata?.errorResponses.some((error) => error.status === response.status))
				throw new ContractViolation(`Undeclared API error status ${response.status}`)
			if (response.status === 401) onUnauthorized?.()
			const message =
				typeof data === 'object' &&
				data !== null &&
				'error' in data &&
				typeof data.error === 'string'
					? data.error
					: `Request failed (${response.status})`
			throw new ApiError(envelope, response.status, message)
		}
		// The status/body pair was checked against the same OpenAPI source that generates T.
		return envelope as T
	}
}
