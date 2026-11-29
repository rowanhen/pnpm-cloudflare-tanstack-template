import { execFileSync, spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { dirname, basename, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { z } from 'zod'

const maxAgeDays = 30
const cutoff = Date.now() / 1000 - maxAgeDays * 86_400
const root = fileURLToPath(new URL('../..', import.meta.url))

// Use Oxlint's parsed comment spans so generated files, ignored files and string literals stay excluded.
const scan = spawnSync(
	process.execPath,
	[join(root, 'node_modules/oxlint/bin/oxlint'), '--format', 'json', ...process.argv.slice(2)],
	{
		encoding: 'utf8',
		timeout: 120_000,
		maxBuffer: 32 * 1024 * 1024,
	},
)
if (scan.error) throw scan.error
if (scan.status !== 0) throw new Error(scan.stderr || scan.stdout || 'Could not scan comments')
const diagnostics = z
	.array(
		z.object({
			code: z.string().optional(),
			filename: z.string(),
			labels: z.array(
				z.object({
					span: z.object({
						offset: z.number(),
						length: z.number(),
						line: z.number(),
					}),
				}),
			),
		}),
	)
	.parse(JSON.parse(scan.stdout).diagnostics)
const files = new Map<string, { source: Buffer; lines: Set<number> }>()
for (const diagnostic of diagnostics) {
	if (diagnostic.code !== 'project(prevent-code-comments)') continue
	const file = files.get(diagnostic.filename) ?? {
		source: readFileSync(diagnostic.filename),
		lines: new Set<number>(),
	}
	files.set(diagnostic.filename, file)
	const { offset, length, line } = diagnostic.labels[0].span
	const comment = file.source.subarray(offset, offset + length).toString()
	if (!comment.startsWith('//') && !comment.startsWith('/*')) continue
	for (const [index, body] of comment.slice(2).split('\n').entries()) {
		if (/\bTODO\b/.test(body) || /^[\t *]*@?todo\b/i.test(body)) file.lines.add(line + index)
	}
}
for (const [path, { source, lines }] of files) {
	if (!lines.size) continue
	const name = basename(path)
	const git = (args: string[], input?: Buffer) =>
		execFileSync('git', ['--literal-pathspecs', ...args], {
			cwd: dirname(path),
			encoding: 'utf8',
			timeout: 10_000,
			input,
			stdio: ['pipe', 'pipe', 'pipe'],
		})
	if (!git(['ls-files', '--', name]) || !git(['rev-parse', '--revs-only', 'HEAD']).trim()) continue
	const ranges = [...lines].flatMap((line) => ['-L', `${line},${line}`])
	const blame = git(
		['blame', '-w', '--line-porcelain', '--contents', '-', ...ranges, '--', name],
		source,
	)
	for (const record of blame.matchAll(
		/^([a-f0-9]+) \d+ (\d+)(?: \d+)?\n[\s\S]*?^committer-time (\d+)$/gm,
	)) {
		const [, commit, line, committedAt] = record
		if (/^0+$/.test(commit) || Number(committedAt) >= cutoff) continue
		console.error(
			`${path}:${line}: error project/no-stale-todo: This TODO is over ${maxAgeDays} days old. Resolve it or move the remaining work to an issue.`,
		)
		process.exitCode = 1
	}
}
