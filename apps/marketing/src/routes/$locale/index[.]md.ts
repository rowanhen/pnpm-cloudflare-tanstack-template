import { createFileRoute } from '@tanstack/react-router'
import { homepageMarkdown } from './-homepage'

export const Route = createFileRoute('/$locale/index.md')({
	server: { handlers: { GET: ({ params }) => homepageMarkdown(params.locale) } },
})
