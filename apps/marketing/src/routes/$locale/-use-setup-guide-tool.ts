import { useEffect } from 'react'

export function useSetupGuideTool(locale: string) {
	useEffect(() => {
		const tool = {
			name: 'read_setup_guide',
			description: 'Find the setup guide for this starter.',
			inputSchema: { type: 'object', properties: {} },
			execute: async () => ({
				content: [
					{
						type: 'text',
						text: new URL(`/${locale}/guides/getting-started`, location.origin).href,
					},
				],
			}),
		}
		const page: Document & {
			modelContext?: {
				registerTool(definition: typeof tool, options: { signal: AbortSignal }): Promise<void>
			}
		} = document
		if (!page.modelContext) return
		const controller = new AbortController()
		void page.modelContext.registerTool(tool, { signal: controller.signal }).catch(() => {
			if (!controller.signal.aborted) console.error('WebMCP setup guide registration failed')
		})
		return () => controller.abort()
	}, [locale])
}
