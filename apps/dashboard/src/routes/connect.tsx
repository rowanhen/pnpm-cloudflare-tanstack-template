import { Button, Alert } from '@leitware/composables'
import { createFileRoute, useLocation } from '@tanstack/react-router'
import { AppShell, useHydrated } from '@workspace/shared'
import { useState } from 'react'
import { submitAuth, authPageHeaders } from '../lib/connection-auth'

export const Route = createFileRoute('/connect')({
	component: Connect,
	headers: authPageHeaders,
})
function Connect() {
	const hydrated = useHydrated()
	const [busy, setBusy] = useState(false)
	const [error, setError] = useState('')
	const callback = URL.parse(new URLSearchParams(useLocation().searchStr).get('redirect_uri') ?? '')
	async function consent(accept: boolean) {
		setBusy(true)
		try {
			const url = await submitAuth('oauth2/consent', {
				accept,
				oauth_query: window.location.search.slice(1),
			})
			if (!url)
				throw new Error('The connection request has expired. Start again from your connector.')
			window.location.assign(url)
		} catch (cause) {
			setError(cause instanceof Error ? cause.message : 'Connection failed')
			setBusy(false)
		}
	}
	return (
		<AppShell title="Connect your workspace">
			<p>
				Allow the application at {callback?.origin ?? 'the requested callback'} to use all enabled
				workspace tools as you, including creating, updating and deleting your todos?
			</p>
			<Button disabled={!hydrated || busy} onClick={() => consent(true)}>
				Allow connection
			</Button>
			<Button disabled={!hydrated || busy} onClick={() => consent(false)}>
				Cancel
			</Button>
			{error && <Alert type="negative">{error}</Alert>}
		</AppShell>
	)
}
