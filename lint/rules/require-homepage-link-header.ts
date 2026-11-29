import { defineRule, type ESTree } from '@oxlint/plugins'

function property(node: ESTree.Node | null | undefined, name: string, ignoreCase = false) {
	if (node?.type !== 'ObjectExpression') return
	for (const field of [...node.properties].reverse()) {
		if (field.type === 'SpreadElement' || field.computed) return
		const key =
			field.key.type === 'Identifier'
				? field.key.name
				: field.key.type === 'Literal'
					? field.key.value
					: undefined
		if (typeof key === 'string' && (ignoreCase ? key.toLowerCase() : key) === name)
			return field.value
	}
}

function advertisesCatalog(init: ESTree.Node | null | undefined) {
	if (init?.type !== 'CallExpression' || init.callee.type !== 'CallExpression') return false
	const factory = init.callee
	if (
		factory.callee.type !== 'Identifier' ||
		factory.callee.name !== 'createFileRoute' ||
		factory.arguments[0]?.type !== 'Literal' ||
		factory.arguments[0].value !== '/$locale/'
	)
		return false
	const headers = property(init.arguments[0], 'headers')
	if (headers?.type !== 'ArrowFunctionExpression' && headers?.type !== 'FunctionExpression')
		return false
	let result: ESTree.Node | null = headers.body
	if (result?.type === 'BlockStatement') {
		const [first] = result.body
		if (result.body.length !== 1 || first.type !== 'ReturnStatement') return false
		result = first.argument
	}
	const link = property(result, 'link', true)
	if (link?.type !== 'Literal' || typeof link.value !== 'string') return false
	const members = link.value.match(/(?:<[^>]*>|"(?:\\.|[^"\\])*"|[^,<"])+/g) ?? []
	return members.some((member) => {
		const [target, ...parameters] = member.match(/(?:"(?:\\.|[^"\\])*"|[^;"])+/g) ?? []
		return (
			target?.trim() === '</.well-known/api-catalog>' &&
			parameters.some((parameter) => {
				const match = /^\s*rel\s*=\s*(?:"([^"]+)"|([^\s"]+))\s*$/i.exec(parameter)
				return (match?.[1] ?? match?.[2])?.toLowerCase().split(/\s+/).includes('api-catalog')
			})
		)
	})
}

export const requireHomepageLinkHeader = defineRule({
	create(context) {
		return {
			Program(node) {
				const valid = node.body.some(
					(statement) =>
						statement.type === 'ExportNamedDeclaration' &&
						statement.declaration?.type === 'VariableDeclaration' &&
						statement.declaration.declarations.some(
							(decl) =>
								decl.id.type === 'Identifier' &&
								decl.id.name === 'Route' &&
								advertisesCatalog(decl.init),
						),
				)
				if (!valid)
					context.report({
						node,
						message:
							'The homepage Route headers callback must return a Link to </.well-known/api-catalog> with rel="api-catalog".',
					})
			},
		}
	},
})
