import { relative, sep } from 'node:path'
import type { Repository } from 'es-git'
import { defineRule } from '@oxlint/plugins'

const maxAgeDays = 30

export function noStaleTodo(repository: Repository) {
	return defineRule({
		create(context) {
			return {
				Program() {
					const source = context.sourceCode
					const markers = new Map<number, number>()
					for (const comment of source.getAllComments()) {
						if (comment.type === 'Shebang') continue
						for (const match of comment.value.matchAll(/\bTODO\b|^[\t *]*@?[Tt][Oo][Dd][Oo]\b/gm)) {
							const offset = comment.range[0] + 2 + match.index + match[0].length - 4
							const { line, column } = source.getLocFromIndex(offset)
							markers.set(line, column)
						}
					}
					if (!markers.size) return

					const root = repository.workdir()
					if (!root || repository.isEmpty()) return
					const path = relative(root, context.physicalFilename).split(sep).join('/')
					if (!repository.head().peelToTree().getPath(path)) return

					const blame = repository
						.blameFile(path, { ignoreWhitespace: true })
						.buffer(Buffer.from(source.text))
					const cutoff = Date.now() - maxAgeDays * 86_400_000
					for (const [line, column] of markers) {
						const { finalCommitId } = blame.getHunkByLine(line)
						if (
							/^0+$/.test(finalCommitId) ||
							repository.getCommit(finalCommitId).time().getTime() >= cutoff
						)
							continue
						context.report({
							loc: { start: { line, column }, end: { line, column: column + 4 } },
							message: `This TODO is over ${maxAgeDays} days old. Resolve it or move the remaining work to an issue.`,
						})
					}
				},
			}
		},
	})
}
