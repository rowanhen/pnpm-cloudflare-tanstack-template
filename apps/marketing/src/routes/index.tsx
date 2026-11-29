import { createFileRoute, redirect } from '@tanstack/react-router'
import { defaultLocale } from '../lib/locale'

const homepage = `/${defaultLocale}`

export const Route = createFileRoute('/')({
	server: {
		handlers: {
			GET: () =>
				new Response(null, {
					status: 308,
					headers: { Location: homepage, Link: '</.well-known/api-catalog>; rel="api-catalog"' },
				}),
		},
	},
	beforeLoad: () => {
		throw redirect({ href: homepage, statusCode: 308 })
	},
})
