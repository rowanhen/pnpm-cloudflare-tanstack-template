import { createFileRoute } from '@tanstack/react-router'
import contract from '@workspace/contracts/openapi.json'

export const Route = createFileRoute('/openapi.json')({
	server: { handlers: { GET: () => Response.json(contract) } },
})
