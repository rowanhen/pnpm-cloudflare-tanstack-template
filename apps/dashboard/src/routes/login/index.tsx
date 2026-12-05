import {
	Alert,
	Button,
	Field,
	FieldLabel,
	Input,
	OTPInput,
	Typography,
} from '@leitware/composables'
import { appTitle, useHydrated } from '@workspace/shared'
import { useState } from 'react'
import { createFileRoute, redirect } from '@tanstack/react-router'
import { getSession } from '../../lib/session'
import { loginSearch, loginReturnPath } from '../../lib/login'
import { submitAuth, authPageHeaders } from '../../lib/connection-auth'

export const Route = createFileRoute('/login/')({
	validateSearch: loginSearch,
	headers: authPageHeaders,
	beforeLoad: async ({ search, location }) => {
		if (!new URLSearchParams(location.searchStr).has('sig') && (await getSession()))
			throw redirect({ href: loginReturnPath(search) })
	},
	head: () => ({ meta: [{ title: appTitle('Sign in') }] }),
	component: LoginPage,
})
function LoginPage() {
	const search = Route.useSearch()
	const hydrated = useHydrated()
	const [email, setEmail] = useState('')
	const [sent, setSent] = useState(false)
	const [otp, setOtp] = useState('')
	const [busy, setBusy] = useState(false)
	const [error, setError] = useState('')
	return (
		<main className="grid min-h-dvh place-items-center px-4 py-8">
			<form
				className="flex w-full min-w-0 max-w-sm flex-col gap-4"
				onSubmit={async (event) => {
					event.preventDefault()
					if (busy) return
					setBusy(true)
					setError('')
					try {
						if (sent) {
							const query = new URLSearchParams(window.location.search)
							const url = await submitAuth('sign-in/email-otp', {
								email,
								otp,
								...(query.has('sig') ? { oauth_query: query.toString() } : {}),
							})
							window.location.assign(url ?? loginReturnPath(search))
						} else {
							await submitAuth('email-otp/send-verification-otp', { email, type: 'sign-in' })
							setSent(true)
						}
					} catch (cause) {
						setError(cause instanceof Error ? cause.message : 'Sign-in failed.')
					} finally {
						setBusy(false)
					}
				}}
			>
				<Typography as="h1" variant="heading-500" className="text-center">
					Sign in
				</Typography>
				{sent ? (
					<>
						<p className="text-center wrap-anywhere">Enter the six-digit code sent to {email}.</p>
						<OTPInput
							className="self-center"
							aria-label="Sign-in code"
							value={otp}
							onValueChange={setOtp}
							required
							disabled={!hydrated || busy}
						/>
					</>
				) : (
					<Field>
						<FieldLabel htmlFor="login-email">Email address</FieldLabel>
						<Input
							id="login-email"
							required
							type="email"
							autoComplete="email"
							value={email}
							onChange={(event) => setEmail(event.target.value)}
							disabled={!hydrated || busy}
						/>
					</Field>
				)}
				<Button
					type="submit"
					variant="primary"
					disabled={!hydrated || busy || (sent && otp.length !== 6)}
				>
					{sent ? 'Sign in' : 'Email me a code'}
				</Button>
				{sent && (
					<Button
						type="button"
						disabled={!hydrated || busy}
						onClick={() => {
							setSent(false)
							setOtp('')
							setError('')
						}}
					>
						Request another code
					</Button>
				)}
				{error && <Alert type="negative">{error}</Alert>}
			</form>
		</main>
	)
}
