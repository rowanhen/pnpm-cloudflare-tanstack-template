import { tanstackStart } from '@tanstack/react-start/plugin/vite'
import tailwindcss from '@tailwindcss/vite'
import viteReact from '@vitejs/plugin-react'
import { nitro } from 'nitro/vite'
import { defineConfig, loadEnv } from 'vite'

import { discoveryAssets } from './discovery-assets.ts'

export default defineConfig(({ mode }) => {
	const assets = discoveryAssets(
		loadEnv(mode, process.cwd(), 'VITE_').VITE_SITE_URL ?? 'http://localhost:3000',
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
