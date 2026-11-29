import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdtemp, mkdir, cp, copyFile, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { z } from 'zod'
import { describe, onTestFinished, test } from 'vitest'

const root = fileURLToPath(new URL('../..', import.meta.url))

describe('comment lint', () => {
	test('when TODOs have different histories, only marker lines older than 30 days fail lint', async () => {
		const cwd = await mkdtemp(join(tmpdir(), 'comment-lint-'))
		onTestFinished(() => rm(cwd, { recursive: true, force: true }))
		await copyFile(join(root, '.oxlintrc.json'), join(cwd, '.oxlintrc.json'))
		await cp(join(root, 'lint'), join(cwd, 'lint'), { recursive: true })
		await symlink(join(root, 'node_modules'), join(cwd, 'node_modules'), 'dir')
		const git = (args: string[], env = process.env) => execFileSync('git', args, { cwd, env })
		git(['init', '--quiet'])
		const path = join(cwd, 'example.ts')
		const old =
			[
				'/**',
				' * TODO(owner): retire the fallback',
				' */',
				'// Explain the constraint.',
				'export const label = "TODO: just text"',
			].join('\n') + '\n'
		await writeFile(path, old)
		await mkdir(join(cwd, 'generated'))
		await writeFile(join(cwd, 'generated/example.ts'), '// TODO: generated\n')
		const commit = (daysAgo: number, authorDaysAgo = daysAgo) => {
			const date = new Date(Date.now() - daysAgo * 86_400_000).toISOString()
			git(['add', 'example.ts', 'generated'])
			git(
				[
					'-c',
					'user.name=Test',
					'-c',
					'user.email=test@example.test',
					'-c',
					'commit.gpgsign=false',
					'commit',
					'--quiet',
					'-m',
					'fixture',
				],
				{
					...process.env,
					GIT_AUTHOR_DATE: new Date(Date.now() - authorDaysAgo * 86_400_000).toISOString(),
					GIT_COMMITTER_DATE: date,
				},
			)
		}
		commit(31)
		const recent = old + '// todo: recent marker\n'
		await writeFile(path, recent)
		commit(29, 60)
		await writeFile(path, '// TODO: working tree\n' + recent)
		await writeFile(join(cwd, 'new.ts'), '// TODO: untracked\n')
		const lint = (paths = ['example.ts', 'new.ts', 'generated/example.ts']) =>
			spawnSync(
				process.execPath,
				[join(root, 'node_modules/oxlint/bin/oxlint'), '--format', 'json', ...paths],
				{ cwd, encoding: 'utf8' },
			)
		const stale = lint()
		assert.equal(stale.status, 1, stale.stdout + stale.stderr)
		const diagnostics = z
			.array(
				z.object({
					code: z.string(),
					severity: z.string(),
					labels: z.array(z.object({ span: z.object({ line: z.number() }) })),
				}),
			)
			.safeParse(JSON.parse(stale.stdout).diagnostics)
		assert.ok(diagnostics.success, stale.stdout + stale.stderr)
		assert.deepEqual(
			diagnostics.data
				.filter((item) => item.severity === 'error')
				.map((item) => [item.code, item.labels[0].span.line]),
			[['project(no-stale-todo)', 3]],
			stale.stdout + stale.stderr,
		)
		assert.equal(
			diagnostics.data.filter(
				(item) => item.code === 'project(prevent-code-comments)' && item.severity === 'warning',
			).length,
			5,
		)
		await writeFile(path, '/* oxlint-disable project/prevent-code-comments */\n' + recent)
		const onlyStale = lint(['example.ts'])
		assert.equal(onlyStale.status, 1, onlyStale.stdout + onlyStale.stderr)
		assert.match(onlyStale.stdout, /project\(no-stale-todo\)/)
		assert.doesNotMatch(onlyStale.stdout, /project\(prevent-code-comments\)/)

		await writeFile(
			path,
			recent.replace('TODO(owner): retire the fallback', 'Keep the legacy wire format.'),
		)
		const clean = lint()
		assert.equal(clean.status, 0, clean.stdout + clean.stderr)
	})
})
