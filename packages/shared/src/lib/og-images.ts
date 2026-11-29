export const ogSize = { width: 1200, height: 630 }

type Card = { title: string; description: string }
export type OgImages = {
	brand: string
	default: Card
	overrides: Record<string, Card & { slug: string }>
}

export function ogImagePath(slug?: string) {
	return slug ? `/og/${slug}.png` : '/og.png'
}

export function ogImageMeta(
	images: OgImages,
	origin: string,
	match?: { pathname: string; routeId: string },
) {
	const key = (path: string) => path.replace(/\/$/, '') || '/'
	const override =
		match && (images.overrides[key(match.pathname)] ?? images.overrides[key(match.routeId)])
	const card = override ?? images.default
	const url = new URL(ogImagePath(override?.slug), origin).href
	return [
		{ property: 'og:image', content: url },
		{ property: 'og:image:width', content: String(ogSize.width) },
		{ property: 'og:image:height', content: String(ogSize.height) },
		{ property: 'og:image:alt', content: `${images.brand} — ${card.title}. ${card.description}` },
		{ name: 'twitter:card', content: 'summary_large_image' },
		{ name: 'twitter:image', content: url },
	]
}
