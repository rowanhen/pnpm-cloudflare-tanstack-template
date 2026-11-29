import { tanstackStart } from '@tanstack/react-start/plugin/vite'
import tailwindcss from '@tailwindcss/vite'
import viteReact from '@vitejs/plugin-react'
import { nitro } from 'nitro/vite'
import { defineConfig, loadEnv } from 'vite'

import { publishOgImages } from '../../packages/shared/og/render.tsx'
import { APP_NAME } from '@workspace/shared/project'
import { dashboardImages } from './src/lib/og-images.ts'

export default defineConfig(async ({ mode }) => {
	const env = loadEnv(mode, process.cwd(), 'VITE_')
	await publishOgImages(dashboardImages(env.VITE_SITE_NAME ?? APP_NAME), 'public')
	return {
		server: { port: 3001 },
		resolve: { tsconfigPaths: true },
		plugins: [
			tailwindcss(),
			tanstackStart(),
			nitro({ preset: 'cloudflare-pages', devServer: { runner: 'node-worker' } }),
			viteReact(),
		],
	}
})
