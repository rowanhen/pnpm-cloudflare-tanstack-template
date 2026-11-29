import type { OgImages } from '@workspace/shared/lib/og-images'
import guide from '../routes/$locale/guides/getting-started/-copy/en.ts'

export function marketingImages(brand: string): OgImages {
	return {
		brand,
		default: { title: 'Build on Cloudflare', description: 'A TypeScript starter by Leitware.' },
		overrides: {
			'/$locale/guides/getting-started': {
				slug: 'getting-started',
				title: guide.title,
				description: guide.intro,
			},
		},
	}
}
