import { discoverRepository } from 'es-git'
import { definePlugin } from '@oxlint/plugins'
import { noDirectPosthogImports } from './rules/no-direct-posthog-imports.ts'
import { noStaleTodo } from './rules/no-stale-todo.ts'
import { preventCodeComments } from './rules/prevent-code-comments.ts'
import { requireTestName } from './rules/require-test-name.ts'
import { requireTestSuite } from './rules/require-test-suite.ts'
import { requireFeatureTestLocation } from './rules/require-feature-test-location.ts'
import { noCrossFeatureTestImports } from './rules/no-cross-feature-test-imports.ts'
import { requireModuleTestLocation } from './rules/require-module-test-location.ts'

import { requireHomepageLinkHeader } from './rules/require-homepage-link-header.ts'

export default definePlugin({
	meta: { name: 'project' },
	rules: {
		'require-homepage-link-header': requireHomepageLinkHeader,
		'prevent-code-comments': preventCodeComments,
		'no-direct-posthog-imports': noDirectPosthogImports,
		'no-stale-todo': noStaleTodo(await discoverRepository(import.meta.dirname)),
		'require-test-name': requireTestName,
		'require-test-suite': requireTestSuite,
		'require-feature-test-location': requireFeatureTestLocation,
		'no-cross-feature-test-imports': noCrossFeatureTestImports,
		'require-module-test-location': requireModuleTestLocation,
	},
})
