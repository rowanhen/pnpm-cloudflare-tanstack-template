import type { OgImages } from '@workspace/shared/lib/og-images'

export function dashboardImages(brand: string): OgImages {
	return {
		brand,
		default: { title: 'Dashboard', description: 'Your workspace, files and billing.' },
		overrides: {},
	}
}
