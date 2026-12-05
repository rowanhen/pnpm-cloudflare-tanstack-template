import { Alert, Button, Skeleton, Input, Field, FieldLabel } from '@leitware/composables'
import { useMemo, useState, useSyncExternalStore } from 'react'
import { loadStripe } from '@stripe/stripe-js'
import {
	CheckoutElementsProvider,
	PaymentElement,
	useCheckoutElements,
} from '@stripe/react-stripe-js/checkout'

const clients = new Map<string, ReturnType<typeof loadStripe>>()
function stripeClient(key: string) {
	const existing = clients.get(key)
	if (existing) return existing
	const client = loadStripe(key)
	clients.set(key, client)
	return client
}
function subscribeToTheme(onChange: () => void) {
	const observer = new MutationObserver(onChange)
	observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
	return () => observer.disconnect()
}
function readAppearance(dark: boolean) {
	if (typeof document === 'undefined') return undefined
	const root = document.documentElement
	const styles = getComputedStyle(root)
	return {
		theme: dark ? ('night' as const) : ('stripe' as const),
		variables: {
			colorPrimary: styles.getPropertyValue('--bg-fill-primary').trim(),
			colorText: styles.getPropertyValue('--text-default').trim(),
			colorBackground: styles.getPropertyValue('--bg-surface-default').trim(),
			fontFamily: styles.fontFamily,
			borderRadius: styles.getPropertyValue('--radius').trim(),
		},
	}
}
export default function PaymentForm({
	publishableKey,
	clientSecret,
	collectEmail = false,
	submitLabel,
	onComplete,
	onBack,
}: {
	publishableKey: string
	clientSecret: string
	collectEmail?: boolean
	submitLabel?: string
	onComplete: () => void | Promise<void>
	onBack?: () => void
}) {
	const dark = useSyncExternalStore(
		subscribeToTheme,
		() => document.documentElement.classList.contains('dark'),
		() => false,
	)
	const appearance = useMemo(() => readAppearance(dark), [dark])

	return (
		<CheckoutElementsProvider
			stripe={stripeClient(publishableKey)}
			options={{
				clientSecret,
				elementsOptions: {
					appearance,
				},
			}}
		>
			<Form
				collectEmail={collectEmail}
				submitLabel={submitLabel}
				onComplete={onComplete}
				onBack={onBack}
			/>
		</CheckoutElementsProvider>
	)
}
function Form({
	collectEmail,
	submitLabel,
	onComplete,
	onBack,
}: {
	collectEmail: boolean
	submitLabel?: string
	onComplete: () => void | Promise<void>
	onBack?: () => void
}) {
	const checkout = useCheckoutElements()
	const [submission, setSubmission] = useState<
		{ status: 'idle' | 'confirming' | 'redirecting' } | { status: 'error'; message: string }
	>({ status: 'idle' })
	const busy = submission.status === 'confirming' || submission.status === 'redirecting'
	const [email, setEmail] = useState('')
	const back = onBack && (
		<Button type="button" variant="ghost" disabled={busy} onClick={onBack}>
			Back to products
		</Button>
	)
	if (checkout.type === 'loading')
		return (
			<div className="flex min-w-0 flex-col gap-5">
				<Skeleton className="h-60" aria-label="Loading payment form" />
				{back}
			</div>
		)
	if (checkout.type === 'error')
		return (
			<div className="flex min-w-0 flex-col gap-5">
				<Alert type="negative">
					Unable to load the payment form. Please refresh and try again.
				</Alert>
				{back}
			</div>
		)
	return (
		<form
			className="space-y-6"
			onSubmit={async (event) => {
				event.preventDefault()
				if (busy) return
				setSubmission({ status: 'confirming' })
				try {
					const result = await checkout.checkout.confirm({
						redirect: 'if_required',
						...(collectEmail ? { email: email.trim() } : {}),
					})
					if (result.type === 'error') {
						setSubmission({ status: 'error', message: result.error.message })
					} else {
						setSubmission({ status: 'redirecting' })
						await onComplete()
					}
				} catch {
					setSubmission({
						status: 'error',
						message: 'Payment could not be confirmed. Please try again.',
					})
				}
			}}
		>
			{collectEmail && (
				<Field>
					<FieldLabel htmlFor="checkout-email">Email</FieldLabel>
					<Input
						id="checkout-email"
						type="email"
						autoComplete="email"
						required
						maxLength={254}
						disabled={busy}
						value={email}
						onChange={(event) => setEmail(event.target.value)}
					/>
				</Field>
			)}
			<PaymentElement options={{ layout: 'tabs', wallets: { link: 'never' } }} />
			{submission.status === 'error' && <Alert type="negative">{submission.message}</Alert>}
			<Button variant="primary" className="w-full" size="lg" disabled={busy} type="submit">
				{busy ? 'Confirming…' : (submitLabel ?? `Pay ${checkout.checkout.total.total.amount}`)}
			</Button>
			{back}
		</form>
	)
}
