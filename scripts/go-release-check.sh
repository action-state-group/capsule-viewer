#!/usr/bin/env bash
# SPDX-License-Identifier: Apache-2.0
#
# The deprecation-only copy of this check, on the protected deprecate/go branch alone
# (actionstate docs/design/one-release.md 2.8). main's copy keeps the normal release rules.
#
#   scripts/go-release-check.sh <version>
#
# It refuses unless the commit is on origin/deprecate/go, go/ differs from go/v0.43.0
# by exactly one added "// Deprecated:" line in go/go.mod, and vet and tests pass.
set -euo pipefail

version="${1:-}"
printf '%s\n' "$version" | grep -Eqx '0\.(4[4-9]|[5-9][0-9])\.[0-9]+' \
  || { echo "usage: scripts/go-release-check.sh <version after 0.43.0>" >&2; exit 2; }
cd "$(git rev-parse --show-toplevel)"
head="$(git rev-parse HEAD)"
[ -z "$(git status --porcelain)" ] \
  || { echo "go-release-check: commit or discard every change first; the tag gets $head, not the working tree" >&2; exit 1; }
git merge-base --is-ancestor "$head" origin/deprecate/go \
  || { echo "go-release-check: $head is not on origin/deprecate/go (fetch it first?)" >&2; exit 1; }
changed="$(git diff --no-renames --name-only go/v0.43.0 "$head" -- go/)"
[ "$changed" = go/go.mod ] \
  || { printf 'go-release-check: a deprecation release changes go/go.mod alone, not:\n%s\n' "${changed:-<nothing>}" >&2; exit 1; }
lines="$(git diff -U0 go/v0.43.0 "$head" -- go/go.mod | grep '^[-+]' | grep -v '^[-+][-+]' || true)"
case "$lines" in
  *$'\n'*) ;;
  '+// Deprecated: '*) (cd go && go vet ./... && go test ./...)
                      echo "go-release-check: $head can be tagged go/v$version"; exit 0 ;;
esac
printf 'go-release-check: go/go.mod may gain only the "// Deprecated:" line, not:\n%s\n' "$lines" >&2
exit 1
