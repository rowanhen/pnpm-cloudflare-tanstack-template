import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdtemp, mkdir, copyFile, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, onTestFinished, test } from 'vitest'

const root = fileURLToPath(new URL('../..', import.meta.url))

describe('comment lint', () => {
	test('when TODOs have different histories, only marker lines older than 30 days fail lint', async () => {
		const cwd = await mkdtemp(join(tmpdir(), 'comment-lint-'))
		onTestFinished(() => rm(cwd, { recursive: true, force: true }))
		await copyFile(join(root, '.oxlintrc.json'), join(cwd, '.oxlintrc.json'))
		await symlink(join(root, 'lint'), join(cwd, 'lint'), 'dir')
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
		const commit = (daysAgo: number) => {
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
					GIT_AUTHOR_DATE: date,
					GIT_COMMITTER_DATE: date,
				},
			)
		}
		commit(31)
		const recent = old + '// todo: recent marker\n'
		await writeFile(path, recent)
		commit(29)
		await writeFile(path, '// TODO: working tree\n' + recent)
		await writeFile(join(cwd, 'new.ts'), '// TODO: untracked\n')
		const paths = ['example.ts', 'new.ts', 'generated/example.ts']
		const warnings = execFileSync(
			process.execPath,
			[join(root, 'node_modules/oxlint/bin/oxlint'), '--format', 'unix', ...paths],
			{ cwd, encoding: 'utf8' },
		)
		assert.equal(warnings.match(/Does the code already explain this/g)?.length, 5)
		const lint = () =>
			spawnSync(process.execPath, [join(root, 'lint/rules/no-stale-todo.ts'), ...paths], {
				cwd,
				encoding: 'utf8',
			})
		const stale = lint()
		assert.equal(stale.status, 1, stale.stdout + stale.stderr)
		assert.match(stale.stderr.trim(), /^example\.ts:3: error project\/no-stale-todo: [^\n]+$/)

		await writeFile(
			path,
			recent.replace('TODO(owner): retire the fallback', 'Keep the legacy wire format.'),
		)
		const clean = lint()
		assert.equal(clean.status, 0, clean.stdout + clean.stderr)
	})
})
