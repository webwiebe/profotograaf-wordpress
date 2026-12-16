#!/usr/bin/env bash
# Runs Plugin Check (the wordpress.org review tool) against the release copy
# on the stack started by up.sh. Fails on any error, and on any warning that
# scripts/plugin-check-baseline.txt does not list (or lists but is gone): see
# scripts/check-plugin-check.mjs.
set -euo pipefail

root="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
compose=(docker compose -f "$root/tests/e2e/docker-compose.yml")
wp() { "${compose[@]}" run --rm -T cli wp "$@"; }

wp plugin install plugin-check --activate
report="$(wp plugin check profotograaf --format=json 2>&1 || true)"
echo "$report" | tail -n 200

cd "$root"
printf '%s\n' "$report" | node scripts/check-plugin-check.mjs
