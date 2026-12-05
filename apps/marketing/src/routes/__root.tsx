import { AppTheme } from '@workspace/shared/components/theme'
import { ogImageMeta } from '@workspace/shared/lib/og-images'
import { APP_NAME } from '@workspace/shared/project'
import { marketingImages } from '../lib/og-images'
import { Analytics } from '@workspace/shared/components/analytics'
import type { ReactNode } from 'react'
import {
	HeadContent,
	Outlet,
	Scripts,
	createRootRouteWithContext,
	useRouterState,
} from '@tanstack/react-router'
import type { QueryClient } from '@tanstack/react-query'
import styles from '@workspace/shared/styles.css?url'
import { defaultLocale, isSupportedLocale } from '../lib/locale'
import { NotFoundScreen } from './-components/not-found'
import { ErrorScreen } from './-components/error'

export const Route = createRootRouteWithContext<{
	queryClient: QueryClient
}>()({
	head: ({ matches }) => ({
		meta: [
			...ogImageMeta(
				marketingImages(import.meta.env.VITE_SITE_NAME ?? APP_NAME),
				import.meta.env.VITE_SITE_URL ?? 'http://localhost:3000',
				matches.at(-1),
			),
			{ charSet: 'utf-8' },
			{ name: 'viewport', content: 'width=device-width, initial-scale=1' },
		],
		links: [
			{ rel: 'icon', href: '/favicon.ico', sizes: '16x16 32x32 48x48' },
			{ rel: 'icon', href: '/favicon.svg', type: 'image/svg+xml', sizes: 'any' },
			{ rel: 'apple-touch-icon', href: '/apple-touch-icon.png', sizes: '180x180' },
			{ rel: 'manifest', href: '/site.webmanifest' },
			{ rel: 'stylesheet', href: styles },
		],
	}),
	component: Outlet,
	shellComponent: RootComponent,
	notFoundComponent: NotFoundScreen,
	errorComponent: ({ error, reset }) => <ErrorScreen error={error} retry={reset} />,
})

const analyticsConfig = {
	key: import.meta.env.VITE_POSTHOG_KEY,
	host: import.meta.env.VITE_POSTHOG_HOST,
	app: 'marketing' as const,
	environment: import.meta.env.VITE_APP_ENV ?? 'development',
	privacyUrl: `${import.meta.env.VITE_SITE_URL ?? 'http://localhost:3000'}/${defaultLocale}/privacy`,
}
function RootComponent({ children }: { children: ReactNode }) {
	const pathname = useRouterState({ select: (state) => state.location.pathname })
	const requestedLocale = pathname.split('/')[1] ?? ''
	const locale = isSupportedLocale(requestedLocale) ? requestedLocale : defaultLocale
	return (
		<html suppressHydrationWarning lang={locale}>
			<head>
				<HeadContent />
			</head>
			<body>
				<AppTheme>{children}</AppTheme>
				<Analytics config={analyticsConfig} pathname={pathname} />
				<Scripts />
			</body>
		</html>
	)
}
