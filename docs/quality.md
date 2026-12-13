# Quality gates

Everything below runs in `.github/workflows/ci.yml` on every pull request and push to main, except changes that touch only Markdown or `docs/` (`paths-ignore`). `.github/workflows/release.yml` calls `.github/workflows/ci.yml` before it releases anything. `make quality` runs most of the checks locally. CI also runs `pnpm audit`, `bin/check-version.sh`, `make i18n-check` and the zip install job, which `make quality` does not, and the Docker E2E and Plugin Check stay in `make e2e` and `make plugin-check`. CI runs Plugin Check as its own job in `.github/workflows/ci.yml`. The E2E suite lives in `.github/workflows/e2e.yml` (nightly, on demand and before a release, which `.github/workflows/release.yml` calls).

Every gate script in `scripts/` has a `*.test.mjs` next to it. CI runs `pnpm test:gates` (all of them) before the gates themselves, because a gate that quietly stopped failing looks exactly like a clean repo.

There is no `continue-on-error` anywhere and no skip flag. `scripts/check-workflows.mjs` enforces that.

## The ratchet rule

Baseline-backed gates (oxlint, file length, PHPStan, dead PHP code, boundaries, Plugin Check warnings) share four properties:

1. A new violation fails.
2. A violation that got worse fails.
3. A violation that is gone but still listed in the baseline fails (the baseline must shrink with the code).
4. The only way to change a baseline is its refresh command, which shows up as a diff a reviewer can argue with.

The baselines are at zero except PHPStan (31 entries covering 45 errors, all in `phpstan-baseline.neon`) and the boundaries gate (21 entries in `scripts/boundaries-baseline.txt`).

## Gates

| Gate | Command | Threshold | Baseline and refresh |
| --- | --- | --- | --- |
| Type check | `pnpm typecheck` (TypeScript 7, `tsc --noEmit`) | strict, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, no errors | none |
| oxlint | `node scripts/oxlint-ratchet.mjs` | complexity 12, max-depth 4, max-params 4, max-lines-per-function 60, plus correctness and a set of recommended rules | `oxlint-baseline.json`, refresh with `node scripts/oxlint-ratchet.mjs --write` |
| oxlint type-aware | `node scripts/oxlint-ratchet.mjs --type-aware` | type-aware rules (oxlint-tsgolint), same ratchet | `oxlint-type-aware-baseline.json`, refresh with `--type-aware --write` |
| knip | `pnpm knip` | no unused files, exports or dependencies | none, config in `knip.json` |
| File length | `pnpm check:file-length` | 500 lines, TS, PHP and `.mjs` sources (tests, vendor and generated output are exempt) | `scripts/file-length-baseline.txt`, refresh with `node scripts/check-file-length.mjs --update-baseline` |
| Dead PHP code | `node scripts/check-dead-php.mjs` | no function, constant or class in `includes/`, `profotograaf.php` or `uninstall.php` that nothing in those files, `blocks/` or `tests/unit/` refers to | `scripts/dead-php-baseline.txt` (empty), refresh with `--update-baseline` |
| PHP complexity | `node scripts/check-php-complexity.mjs` (`make complexity-php`) | cyclomatic complexity 12 and nesting depth 4 per function, the limits oxlint applies to TypeScript | `scripts/php-complexity-baseline.txt` (empty); any function over a limit fails. `--report` prints the findings and exits 0 |
| Layer boundaries (report only) | `node scripts/check-boundaries.mjs --report` | core does not use the Admin, Cli, Leads or Modules namespaces; Leads does not use Admin, Cli or Modules; Admin and Cli use neither Modules nor each other, and may use Leads. Runs with `--report` until it is made blocking | `scripts/boundaries-baseline.txt`, refresh with `--update-baseline` |
| Workflow rules | `node scripts/check-workflows.mjs` | no `continue-on-error`, every action pinned to a version tag or SHA, release jobs have a `needs:` path to a test job and a quality job (through the reusable `.github/workflows/ci.yml`) | none |
| vitest | `pnpm test` | all tests pass | none |
| Diff coverage (TS and PHP) | `node scripts/diff-coverage.mjs --base <sha> ...` | 80% of changed executable lines; diffs under 10 changed executable lines are exempt; a changed file missing from the report counts as uncovered | none |
| Coverage cliff guard | `node scripts/coverage-floor.mjs` | non-blocking: warns when total coverage falls below the floor | floors in `scripts/coverage-floors.json`, keep each at least 1pp below measured |
| PHPCS | `vendor/bin/phpcs` | WordPress Coding Standards | none |
| PHPStan | `vendor/bin/phpstan analyse --memory-limit=2G` | level 8 (`szepeviktor/phpstan-wordpress`) | `phpstan-baseline.neon`; `reportUnmatchedIgnoredErrors: true` gives properties 2 and 3. Refresh with `vendor/bin/phpstan analyse --generate-baseline phpstan-baseline.neon --allow-empty-baseline` |
| PHPUnit | `vendor/bin/phpunit` | all tests pass on PHP 8.1 to 8.4 | none |
| pnpm audit | `pnpm audit --audit-level high` | no high or critical advisory | none |
| composer audit | `composer audit --format=json --locked \| node scripts/composer-audit-gate.mjs` | no high, critical or unrated advisory; lower severities are warnings | none |
| Plugin Check warnings | `make plugin-check` (`scripts/check-plugin-check.mjs`) | no error, no warning outside the baseline | `scripts/plugin-check-baseline.txt`, refresh with `node scripts/check-plugin-check.mjs --update-baseline < report` |
| Block build, Plugin Check, E2E | `pnpm build`, `make plugin-check`, `make e2e` | must pass; E2E (`.github/workflows/e2e.yml`) runs on WordPress 6.9, 7.0, 7.1 and 7.2, the block build and Plugin Check (`.github/workflows/ci.yml`) run once | none |

## Diff coverage

`scripts/diff-coverage.mjs` reads `git diff -U0` against the base (the pull request base, or the commit before a push to main) and joins the changed lines with the coverage report: istanbul JSON from vitest, clover XML from PHPUnit with pcov. Only lines that hold a statement count, so comments, braces and type-only code never fail it. A tag push has no base to diff against, and the gate says so and passes.

To run it locally against main:

```sh
pnpm test:coverage
make coverage-php
node scripts/diff-coverage.mjs --base origin/main --format istanbul \
  --coverage coverage/coverage-final.json --include '^blocks/.*\.tsx?$' \
  --exclude '\.test\.|/test-support/|\.d\.ts$'
node scripts/diff-coverage.mjs --base origin/main --format clover \
  --coverage coverage/php/clover.xml --include '^(includes/.*|profotograaf|uninstall)\.php$'
```

## Updating a baseline

1. Fix the code first. A baseline entry is a debt, not a setting.
2. If the change fixes existing violations, the gate fails until you shrink the baseline: run the refresh command and commit the smaller file.
3. If a new violation is unavoidable, run the refresh command and explain the entry in the pull request. A reviewer reads the baseline diff.

## Dependencies

`.github/dependabot.yml` is paused for now with `open-pull-requests-limit: 0`. When active it opens weekly, grouped pull requests for GitHub Actions, npm (pnpm) and Composer: TypeScript with oxlint and knip, `@wordpress/*`, the test tooling, and PHPCS/WPCS and PHPStan each have a group, and remaining dev dependencies share one. Dependabot waits three days after a release before proposing it.

Three settings live outside the manifests, all in `pnpm-workspace.yaml`: `overrides`, which pin transitive dependencies to patched releases (for example `serialize-javascript`, a high advisory in a transitive dependency of `@wordpress/scripts`), `allowBuilds`, which lists the packages whose install scripts stay off, and `auditConfig.ignoreGhsas`, which skips GHSA-vfj7-8cjw-p6xm.

## Known limits

- `assets/admin/**/*.js` (6 files, about 655 lines of plain JS the plugin ships as is) and the Playwright specs under `tests/e2e/` are JavaScript. They are oxlinted but not type-checked. Converting them to TypeScript is future work.
- `pnpm audit --audit-level high` does not block on moderate or low advisories.

## Proof contract

- [ ] The oxlint ratchet fails on a new rule violation, on a count that went up and on a count that went down without a baseline refresh, for the syntax and the type-aware baseline. Evidence: `scripts/oxlint-ratchet.test.mjs` ("an existing rule going UP fails, and names the rule", "going DOWN fails, so the baseline has to follow the work down", "a type-aware-only rule regresses independently of the syntax baseline"), enforced by the oxlint steps of the `js-quality` job in `.github/workflows/ci.yml`.
- [ ] The file length gate fails on a new file over 500 lines, on a baselined file that got worse and on a stale baseline entry. Evidence: `scripts/check-file-length.test.mjs` ("1. a new violation fails", "2. a baselined file that got worse fails", "3. a baselined file now under the limit fails as stale"), enforced by `pnpm check:file-length` in `.github/workflows/ci.yml`.
- [ ] The Plugin Check gate fails on an error, on a warning the baseline lacks and on a baselined warning that is gone. Evidence: `scripts/check-plugin-check.test.mjs` ("a warning missing from the baseline fails and is named", "a baselined warning that is gone fails as stale"), enforced by the Plugin Check job in `.github/workflows/ci.yml`.
- [ ] The dead PHP code gate and the PHP complexity gate (12 and nesting 4) exit 1 on a new finding, and their baselines are empty. Evidence: `scripts/check-dead-php.test.mjs` ("the script exits 1 on a new finding and names it", "the committed baseline matches the repo") and `scripts/check-php-complexity.test.mjs` ("the script exits 1 on a new function over the limit", "the committed baseline is empty"), enforced in `.github/workflows/ci.yml`.
- [ ] The layer boundaries gate flags a forbidden namespace use and a stale baseline entry, and CI runs it in report mode. Evidence: `scripts/check-boundaries.test.mjs` ("core using a feature layer is a violation", "the script exits 1 on a stale baseline entry"), run as `node scripts/check-boundaries.mjs --report` in `.github/workflows/ci.yml`.
- [ ] The workflow rules fail on `continue-on-error`, an unpinned action and a release job without a test and a quality job upstream. Evidence: `scripts/check-workflows.test.mjs` ("continue-on-error is rejected at job and step level", "action pins", "a release job with no needs fails on both counts", "the repository's own workflows pass every check").
- [ ] Diff coverage fails under 80% of changed executable lines and exempts diffs under 10 lines. The coverage cliff guard only warns. Evidence: `scripts/diff-coverage.test.mjs` ("fails just under the threshold and names the uncovered lines", "a diff under 10 executable lines is exempt even at 0%") and `scripts/coverage-floor.test.mjs` ("a drop under the floor is a warning, never a failure").
- [ ] PHPStan runs at level 8 with unmatched ignored errors reported, so a fixed error has to leave `phpstan-baseline.neon`. Evidence: `scripts/phpstan-config.test.mjs` ("the level is at least 8", "unmatched ignored errors are reported, so a fixed error must leave the baseline", "the baseline is the only source of ignored errors").
- [ ] The composer audit gate blocks high, critical and unrated advisories and only prints lower severities. Evidence: `scripts/composer-audit-gate.test.mjs` ("high and critical block", "an advisory without a severity blocks", "low and medium are reported but do not block").
- [ ] Every gate script has a test that runs before the gates, so a gate that stopped failing is caught. Evidence: `pnpm test:gates` (`node --test scripts/*.test.mjs`), the first gate step of the `js-quality` job in `.github/workflows/ci.yml`.
- [ ] The type check (strict, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`), knip, PHPCS, PHPUnit on PHP 8.1 to 8.4 and `pnpm audit` fail the build when they report a problem. Evidence: the `tsc`, `knip`, `pnpm audit` steps of the `js-quality` job and the `php-quality` and `phpunit` jobs in `.github/workflows/ci.yml`; `tsconfig.json` holds the strict options.
