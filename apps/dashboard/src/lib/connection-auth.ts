export async function submitAuth(
	path: 'oauth2/consent' | 'sign-in/email-otp' | 'email-otp/send-verification-otp',
	body: Record<string, unknown>,
) {
	const response = await fetch('/api/auth/' + path, {
		method: 'POST',
		headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
		body: JSON.stringify(body),
		signal: AbortSignal.timeout(20000),
	})
	if (!response.ok)
		throw new Error(
			response.status === 429
				? 'Too many attempts. Try again later.'
				: response.status === 503
					? 'Email sign-in is unavailable. Try again later.'
					: 'The request failed. Check your details and try again.',
		)
	return authRedirect(await response.json())
}

export function authRedirect(result: unknown) {
	if (
		result &&
		typeof result === 'object' &&
		'redirect' in result &&
		result.redirect === true &&
		'url' in result &&
		typeof result.url === 'string'
	)
		return result.url
}

export const authPageHeaders = () => ({
	'Content-Security-Policy': "frame-ancestors 'none'",
	'Referrer-Policy': 'no-referrer',
	'Cache-Control': 'no-store',
})
