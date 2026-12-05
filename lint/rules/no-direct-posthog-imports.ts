import { defineRule, type ESTree } from '@oxlint/plugins'

export const noDirectPosthogImports = defineRule({
	create(context) {
		function check(source: ESTree.Node | null | undefined) {
			const specifier =
				source?.type === 'Literal'
					? source.value
					: source?.type === 'TemplateLiteral' && source.expressions.length === 0
						? source.quasis[0]?.value.cooked
						: undefined
			if (
				source &&
				typeof specifier === 'string' &&
				/^(?:posthog-(?:js|node)(?:\/|$)|@posthog\/)/.test(specifier)
			)
				context.report({
					node: source,
					message:
						'Use @workspace/observability/browser or @workspace/observability/server so telemetry follows the shared privacy controls.',
				})
		}
		return {
			ImportDeclaration(node) {
				check(node.source)
			},
			ExportNamedDeclaration(node) {
				check(node.source)
			},
			ExportAllDeclaration(node) {
				check(node.source)
			},
			ImportExpression(node) {
				check(node.source)
			},
			TSExternalModuleReference(node) {
				check(node.expression)
			},
			CallExpression(node) {
				if (node.callee.type === 'Identifier' && node.callee.name === 'require')
					check(node.arguments[0])
			},
		}
	},
})
