import { tanstackStart } from '@tanstack/react-start/plugin/vite'
import tailwindcss from '@tailwindcss/vite'
import viteReact from '@vitejs/plugin-react'
import { nitro } from 'nitro/vite'
import { defineConfig, loadEnv } from 'vite'

import { discoveryAssets } from './discovery-assets.ts'
import { publishOgImages } from '../../packages/shared/og/render.tsx'
import { APP_NAME } from '@workspace/shared/project'
import { marketingImages } from './src/lib/og-images.ts'

export default defineConfig(async ({ mode }) => {
	const env = loadEnv(mode, process.cwd(), 'VITE_')
	await publishOgImages(marketingImages(env.VITE_SITE_NAME ?? APP_NAME), 'public')
	const assets = discoveryAssets(
		env.VITE_SITE_URL ?? 'http://localhost:3000',
		env.VITE_API_URL ?? 'http://localhost:8787',
	)
	return {
		server: { port: 3000 },
		resolve: { tsconfigPaths: true },
		plugins: [
			assets.devPlugin,
			tailwindcss(),
			tanstackStart(),
			nitro({
				preset: 'cloudflare-pages',
				hooks: { compiled: (nitro) => assets.publish(nitro.options.output.publicDir) },
				devServer: { runner: 'node-worker' },
			}),
			viteReact(),
		],
	}
})
