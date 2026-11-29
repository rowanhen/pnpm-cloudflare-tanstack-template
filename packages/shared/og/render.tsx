import { readFile, mkdir, readdir, unlink, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { Typography } from '@leitware/composables'
import postcss from 'postcss'
import satori from 'satori'
import sharp from 'sharp'
import { ogImagePath, ogSize, type OgImages } from '../src/lib/og-images.ts'

export async function publishOgImages(images: OgImages, publicDir: string) {
	const appRequire = createRequire(join(process.cwd(), 'package.json'))
	const stylesPath = appRequire.resolve('@workspace/shared/styles.css')
	const resolve = createRequire(stylesPath).resolve
	const stylesheet = postcss.parse(await readFile(stylesPath, 'utf8'))
	const imports: string[] = []
	stylesheet.walkAtRules('import', (rule) => {
		const path = rule.params.match(
			/^['"](@leitware\/composables\/(?:styles\.css|presets\/.+\.css))['"]$/,
		)?.[1]
		if (path) imports.push(path)
	})
	const css = (await Promise.all(imports.map((path) => readFile(resolve(path), 'utf8')))).join('\n')
	const fonts = await Promise.all(
		([400, 700] as const).map(async (weight) => ({
			name: 'Inter Variable',
			weight,
			data: await readFile(resolve(`@fontsource/inter/files/inter-latin-${weight}-normal.woff`)),
		})),
	)
	const overrides = Object.values(images.overrides)
	const slugs = new Set<string>()
	for (const { slug } of overrides) {
		if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slugs.has(slug))
			throw new Error(`Invalid or duplicate OG image slug: ${slug}`)
		slugs.add(slug)
	}
	const overrideDir = join(publicDir, 'og')
	await mkdir(overrideDir, { recursive: true })
	for (const [filename, card] of [
		[ogImagePath(), images.default] as const,
		...overrides.map((card) => [ogImagePath(card.slug), card] as const),
	]) {
		const svg = await satori(
			<div
				style={{
					width: '100%',
					height: '100%',
					display: 'flex',
					flexDirection: 'column',
					padding: 80,
					justifyContent: 'space-between',
					backgroundColor: 'var(--bg-default)',
					color: 'var(--text-default)',
					borderTop: '16px solid var(--bg-fill-brand)',
				}}
			>
				<style>{css}</style>
				<Typography as="div" variant="heading-400">
					{images.brand}
				</Typography>
				<div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
					<Typography as="div" variant="hero-300">
						{card.title}
					</Typography>
					<Typography
						as="div"
						variant="body-300"
						style={{ fontSize: 32, color: 'var(--text-secondary)' }}
					>
						{card.description}
					</Typography>
				</div>
			</div>,
			{ ...ogSize, fonts },
		)
		await writeFile(join(publicDir, filename), await sharp(Buffer.from(svg)).png().toBuffer())
	}
	for (const file of await readdir(overrideDir, { withFileTypes: true })) {
		if (file.isFile() && file.name.endsWith('.png') && !slugs.has(file.name.slice(0, -4)))
			await unlink(join(overrideDir, file.name))
	}
}
