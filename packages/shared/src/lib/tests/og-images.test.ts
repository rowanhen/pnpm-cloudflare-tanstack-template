import assert from 'node:assert/strict'
import { describe, test } from 'vitest'
import { ogImageMeta, type OgImages } from '../og-images.ts'

const images: OgImages = {
	brand: 'Example',
	default: { title: 'Home', description: 'Welcome' },
	overrides: {
		'/guides/$slug': { slug: 'guides', title: 'Guides', description: 'All guides' },
		'/guides/setup': { slug: 'setup', title: 'Setup', description: 'Start here' },
	},
}
const origin = 'https://docs.example.com'
const routeId = '/guides/$slug/'

describe('social image metadata', () => {
	test('when a page has no override, both preview tags use its own origin and default artwork', () => {
		for (const host of [origin, 'https://dashboard.example.com']) {
			const tags = ogImageMeta(images, host, { pathname: '/login', routeId: '/login/' })
			assert.deepEqual(
				tags.find((tag) => tag.property === 'og:image'),
				{ property: 'og:image', content: host + '/og.png' },
			)
			assert.deepEqual(
				tags.find((tag) => tag.name === 'twitter:image'),
				{ name: 'twitter:image', content: host + '/og.png' },
			)
			assert.equal(
				tags.find((tag) => tag.property === 'og:image:alt')?.content,
				'Example — Home. Welcome',
			)
		}
	})

	test('when a parameter has no dedicated artwork, the route preview applies', () => {
		const tags = ogImageMeta(images, origin, { pathname: '/guides/other', routeId })
		assert.equal(
			tags.find((tag) => tag.property === 'og:image')?.content,
			origin + '/og/guides.png',
		)
	})

	test('when a concrete parameter has artwork, its preview and alt text supersede the route default', () => {
		const tags = ogImageMeta(images, origin, { pathname: '/guides/setup/', routeId })
		assert.equal(tags.find((tag) => tag.property === 'og:image')?.content, origin + '/og/setup.png')
		assert.equal(
			tags.find((tag) => tag.name === 'twitter:image')?.content,
			origin + '/og/setup.png',
		)
		assert.equal(
			tags.find((tag) => tag.property === 'og:image:alt')?.content,
			'Example — Setup. Start here',
		)
	})
})
