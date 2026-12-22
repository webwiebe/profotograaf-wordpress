# Everything runs in Docker or with the Node on your PATH.
PHP_IMAGE ?= php:8.3-cli
DOCKER_RUN = docker run --rm -v "$(CURDIR)":/app -w /app
# Pinned: the catalogues in languages/ are the output of this WP-CLI version, and
# the floating tag moved to 3.x, which writes another order.
WP_CLI_IMAGE ?= wordpress:cli-2.12.0-php8.3
# PHP with pcov, for coverage. Built once from tests/php.Dockerfile.
PHP_COV_IMAGE ?= profotograaf-php-cov
PNPM = . scripts/use-pnpm.sh &&

.PHONY: install lint test build e2e e2e-up e2e-down wporg-screenshots docs-screenshots plugin-check pot po mo json i18n i18n-check zip quality quality-js quality-php phpstan coverage-php php-cov-image composer-audit

install:
	$(DOCKER_RUN) -e COMPOSER_CACHE_DIR=/tmp/cc composer:2 install --no-interaction --no-progress
	$(PNPM) pnpm install --frozen-lockfile

lint:
	$(DOCKER_RUN) $(PHP_IMAGE) vendor/bin/phpcs

test:
	$(DOCKER_RUN) $(PHP_IMAGE) vendor/bin/phpunit

build:
	$(PNPM) pnpm build

phpstan:
	$(DOCKER_RUN) $(PHP_IMAGE) vendor/bin/phpstan analyse --no-progress --memory-limit=2G

php-cov-image:
	docker build --progress=plain -t $(PHP_COV_IMAGE) -f tests/php.Dockerfile tests

coverage-php: php-cov-image
	$(DOCKER_RUN) $(PHP_COV_IMAGE) php -d pcov.directory=/app/includes vendor/bin/phpunit --coverage-clover coverage/php/clover.xml

quality-js:
	$(PNPM) pnpm test:gates
	$(PNPM) node scripts/oxlint-ratchet.mjs
	$(PNPM) node scripts/oxlint-ratchet.mjs --type-aware
	$(PNPM) pnpm typecheck
	$(PNPM) pnpm knip
	$(PNPM) pnpm check:file-length
	$(PNPM) node scripts/check-workflows.mjs
	$(PNPM) node scripts/check-dead-php.mjs
	$(PNPM) node scripts/check-boundaries.mjs --report
	$(PNPM) pnpm test:coverage

# composer audit exits non-zero on any advisory; the gate script decides what blocks.
composer-audit:
	mkdir -p coverage
	$(DOCKER_RUN) -e COMPOSER_CACHE_DIR=/tmp/cc composer:2 composer audit --format=json --locked > coverage/composer-audit.json || true
	$(PNPM) node scripts/composer-audit-gate.mjs < coverage/composer-audit.json

# phpcs exits non-zero when it finds anything; the gate script decides what blocks.
complexity-php:
	mkdir -p coverage
	$(DOCKER_RUN) $(PHP_IMAGE) vendor/bin/phpcs --standard=phpcs-complexity.xml.dist --report=json -q > coverage/complexity.json || true
	$(PNPM) node scripts/check-php-complexity.mjs --from-json coverage/complexity.json

quality-php: lint phpstan coverage-php composer-audit complexity-php

# Everything CI runs before a merge, except the Docker E2E and Plugin Check
# (make e2e, make plugin-check). Run the diff-coverage gate yourself with
# scripts/diff-coverage.mjs --base origin/main, see docs/quality.md.
quality: quality-js quality-php build
	$(PNPM) node scripts/coverage-floor.mjs --ts coverage/coverage-summary.json --php coverage/php/clover.xml

e2e-up:
	tests/e2e/up.sh

e2e-down:
	docker compose -f tests/e2e/docker-compose.yml down -v

e2e: e2e-up
	$(PNPM) pnpm exec playwright test; status=$$?; $(MAKE) e2e-down; exit $$status

# Retakes screenshots 5 to 7 of the wordpress.org plugin page (assets/wporg/):
# starts the E2E stack, captures them, optimises the PNGs and stops the stack.
wporg-screenshots: build e2e-up
	$(PNPM) WPORG_SCREENSHOTS=1 pnpm exec playwright test; status=$$?; \
		if [ $$status -eq 0 ]; then python3 assets/wporg/optimise.py; status=$$?; fi; \
		$(MAKE) e2e-down; exit $$status

# Takes the WordPress admin screenshots of the ProFotograaf public docs in four
# languages into test-results/docs-shots/<locale>/: starts the E2E stack,
# captures them and stops the stack.
docs-screenshots: build e2e-up
	$(PNPM) DOCS_SCREENSHOTS=1 pnpm exec playwright test; status=$$?; \
		$(MAKE) e2e-down; exit $$status

plugin-check: e2e-up
	tests/e2e/plugin-check.sh; status=$$?; $(MAKE) e2e-down; exit $$status

# Strings come from PHP, block.json and the built block scripts (build/), so the
# blocks are built first. Block sources are TypeScript, which wp i18n cannot read.
POT_FILE = languages/profotograaf.pot
POT_EXCLUDE = node_modules,vendor,tests,dist,bin,docs,scripts,coverage,playwright-report,test-results,.github,.tools,build/*/block.json
MAKE_POT = $(DOCKER_RUN) --user 0 $(WP_CLI_IMAGE) wp i18n make-pot . $(1) --slug=profotograaf --domain=profotograaf --exclude=$(POT_EXCLUDE) --allow-root

pot: build
	$(call MAKE_POT,$(POT_FILE))

# Merges the .pot into every .po in languages/, so a new locale is a new .po file.
po: pot
	$(DOCKER_RUN) --user 0 $(WP_CLI_IMAGE) wp i18n update-po $(POT_FILE) languages --allow-root

mo: po
	$(DOCKER_RUN) --user 0 $(WP_CLI_IMAGE) wp i18n make-mo languages --allow-root

# Old JSON files are removed first: their names hold a hash of the script path,
# so a renamed script would otherwise leave a stale file behind.
json: po
	rm -f languages/*.json
	$(DOCKER_RUN) --user 0 $(WP_CLI_IMAGE) wp i18n make-json languages --no-purge --allow-root

# Regenerates every file in languages/: .pot, .po, .mo and the script .json files.
i18n: pot po mo json

# Fails on a stale .pot, on a user-facing string that skips __(), or on a
# bundled locale with an untranslated or fuzzy string.
i18n-check: build
	$(PNPM) node scripts/check-i18n.mjs strings
	$(PNPM) node scripts/check-i18n.mjs po languages
	mkdir -p coverage
	$(call MAKE_POT,coverage/profotograaf.pot)
	$(PNPM) node scripts/check-i18n.mjs pot $(POT_FILE) coverage/profotograaf.pot

zip: build
	bin/build-release.sh --zip
