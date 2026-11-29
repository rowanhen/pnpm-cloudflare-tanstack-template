import { execFileSync } from 'node:child_process'
import { basename, dirname, resolve } from 'node:path'
import { defineRule } from '@oxlint/plugins'

const maxAgeDays = 30
const secondsPerDay = 86_400

export const noStaleTodo = defineRule({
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

				const file = resolve(context.filename)
				const name = basename(file)
				const git = (args: string[], input?: string) =>
					execFileSync('git', ['--literal-pathspecs', ...args], {
						cwd: dirname(file),
						encoding: 'utf8',
						timeout: 10_000,
						input,
						stdio: ['pipe', 'pipe', 'pipe'],
					})
				if (!git(['ls-files', '--', name])) return
				if (!git(['rev-parse', '--revs-only', 'HEAD']).trim()) return

				const ranges = [...markers.keys()].flatMap((line) => ['-L', `${line},${line}`])
				const blame = git(
					['blame', '-w', '--line-porcelain', '--contents', '-', ...ranges, '--', name],
					source.text,
				)
				const cutoff = Date.now() / 1000 - maxAgeDays * secondsPerDay
				for (const record of blame.matchAll(
					/^([a-f0-9]+) \d+ (\d+)(?: \d+)?\n[\s\S]*?^committer-time (\d+)$/gm,
				)) {
					const [, commit, lineNumber, committedAt] = record
					if (/^0+$/.test(commit) || Number(committedAt) >= cutoff) continue
					const line = Number(lineNumber)
					const column = markers.get(line)
					if (column === undefined) continue
					context.report({
						loc: { start: { line, column }, end: { line, column: column + 4 } },
						message: `This TODO is over ${maxAgeDays} days old. Resolve it or move the remaining work to an issue.`,
					})
				}
			},
		}
	},
})
