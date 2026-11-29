import { defineRule } from '@oxlint/plugins'

export const preventCodeComments = defineRule({
	create(context) {
		return {
			Program() {
				for (const comment of context.sourceCode.getAllComments()) {
					context.report({
						node: comment,
						message:
							'Does the code already explain this? Keep the comment only if it briefly explains a constraint or decision a reader would otherwise miss.',
					})
				}
			},
		}
	},
})
