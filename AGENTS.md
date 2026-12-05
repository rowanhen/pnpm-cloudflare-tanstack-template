- Avoid dead files, unused exports, unused dependencies and stale references.
- Avoid duplicate business rules, constants, schemas and sources of truth.
- Avoid misleading names, magic values and undocumented assumptions.
- Avoid functions and files with unrelated responsibilities.
- Avoid excessive indirection, pass-through wrappers and speculative abstractions.
- Avoid fragmented logic that requires coordinated edits across many files.
- Avoid hidden dependencies, mutable globals and import-time side effects.
- Avoid circular dependencies and reaching into another component's internals.
- Avoid coupling business rules to transport, storage or presentation details.
- Avoid unchecked external input, unsafe assertions and suppressed type errors.
- Avoid contradictory states, ambiguous optional fields and unhandled variants.
- Avoid duplicated state that can be derived from existing data.
- Avoid swallowed errors, misleading success responses and lost diagnostic causes.
- Avoid leaking secrets, personal data or internal details through logs and errors.
- Avoid missing authorization, ownership checks or data isolation.
- Avoid race conditions, partial writes and missing concurrency guards.
- Avoid duplicate side effects and retries when the previous outcome is uncertain.
- Avoid unbounded work, missing timeouts and ignored cancellation.
- Avoid ambiguous time units and implicit timezone assumptions.
- Avoid unnecessary data fetching, overbroad queries and accidental data exposure.
- Avoid hand-editing generated files or leaving their sources out of sync.
- Avoid incomplete replacements, obsolete callers and stale documentation.
- Avoid removing files without checking runtime, tooling and operational references.
- Avoid tests that mirror implementation details or miss observable regressions.
- Avoid weakening checks, skipping failures or claiming unverified results.
- Avoid unrelated changes and accidental inclusion of existing local work.
- Avoid inaccessible controls, unclear navigation and unnecessary interface complexity.
- Avoid comments that restate code instead of explaining constraints or decisions.

## Terraform

Project infrastructure and state instructions live in [infra/cloud](infra/cloud/README.md).
