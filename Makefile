# Canonical Foreman Makefile contract — client-web archetype.
# See docs/makefile-contract.md.
#
# Same four targets as every Foreman tool; web recipes:
#   check  — typecheck + unit tests; the tag CI quality gate
#   test   — the unit test suite (vitest)
#   build  — install deps + produce the static dist/ (vite build)
#   run    — build, then drive a REAL headless-browser interaction on a bundled
#            fixture and print a PASS/FAIL summary to stdout (smoke-run: make run)
#
# The completion smoke-run judges WORKS vs HOLLOW from what `make run` prints,
# so `run` MUST exercise the real app on real input (a fixture under examples/),
# not just build and serve. Wire tests/smoke.spec.ts to the real canonical
# interaction + DOM assertion as the app takes shape.

.PHONY: install build check test run

# npm install (not ci): the materialized skeleton ships package.json but no
# lockfile yet; install works with or without one. The build phase commits a lock.
install:
	npm install

build: install
	npm run build

check: install
	npm run typecheck
	npm run test

test: install
	npm run test

run: build
	# Ensure the project's exact chromium is present. The reviewer image bakes a
	# chromium at PLAYWRIGHT_BROWSERS_PATH; this is a fast no-op when the version
	# matches @playwright/test and a quick download otherwise (network is available
	# at smoke time, same as pip).
	npx playwright install chromium
	npx playwright test --reporter=list
