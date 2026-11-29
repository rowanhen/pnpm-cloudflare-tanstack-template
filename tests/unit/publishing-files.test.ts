import assert from 'node:assert/strict'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, onTestFinished, test } from 'vitest'
import { publishingFileErrors } from '../../scripts/check-publishing-files.ts'

describe('publishing files', () => {
	test('when a public resource is missing, lint names it and accepts either a static file or a route', async () => {
		const root = await mkdtemp(join(tmpdir(), 'publishing-files-'))
		onTestFinished(() => rm(root, { recursive: true, force: true }))
		const assets = join(root, 'apps/marketing/public')
		const routes = join(root, 'apps/marketing/src/routes')
		await mkdir(join(assets, 'og.png'), { recursive: true })
		await mkdir(routes, { recursive: true })
		await writeFile(join(assets, 'robots.txt'), '')
		await writeFile(join(routes, 'llms[.]txt.ts'), '')
		const errors = publishingFileErrors(root).join('\n')
		assert.doesNotMatch(errors, /robots\.txt|llms\.txt/)
		assert.match(errors, /Missing \/sitemap\.xml/)
		assert.match(errors, /Missing \/og\.png on marketing/)
		assert.match(errors, /Missing \/og\.png on dashboard/)
		const dashboardRoutes = join(root, 'apps/dashboard/src/routes')
		await mkdir(dashboardRoutes, { recursive: true })
		await writeFile(join(dashboardRoutes, 'og[.]png.ts'), '')
		const withDashboardImage = publishingFileErrors(root).join('\n')
		assert.doesNotMatch(withDashboardImage, /Missing \/og\.png on dashboard/)
		assert.match(withDashboardImage, /Missing \/og\.png on marketing/)
		assert.match(errors, /Missing required file: tests\/unit\/agent-discovery\.test\.ts/)
	})
})
