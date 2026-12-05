import { APP_NAME } from '@workspace/shared'

export const repository = 'https://github.com/rowanhen/pnpm-cloudflare-tanstack-template'

export const site = {
	name: import.meta.env.VITE_SITE_NAME ?? APP_NAME,
	description:
		'A TypeScript starter with Email code sign-in, D1, R2, Stripe, API keys and email. Clone it, configure it, and build your next idea.',
	url: (import.meta.env.VITE_SITE_URL ?? 'http://localhost:3000').replace(/\/$/, ''),
	dashboard: import.meta.env.VITE_DASHBOARD_URL ?? 'http://localhost:3001',
}
export const indexable =
	import.meta.env.VITE_NOINDEX !== 'true' &&
	!['localhost', '127.0.0.1'].includes(new URL(site.url).hostname)
export function seo(
	path = '/',
	title = `${site.name} — By Leitware`,
	description = site.description,
	noindex = false,
	article = false,
) {
	const url = `${site.url}${path}`
	return {
		meta: [
			{ title },
			{ name: 'description', content: description },
			{ name: 'robots', content: indexable && !noindex ? 'index, follow' : 'noindex, nofollow' },
			{ property: 'og:type', content: article ? 'article' : 'website' },
			{ property: 'og:site_name', content: site.name },
			{ property: 'og:title', content: title },
			{ property: 'og:description', content: description },
			{ property: 'og:url', content: url },
			{ name: 'twitter:title', content: title },
			{ name: 'twitter:description', content: description },
		],
		links: [{ rel: 'canonical', href: url }],
	}
}
