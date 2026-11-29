#!/usr/bin/env bash
# SPDX-License-Identifier: Apache-2.0
#
# Shows scripts/pageruntime.sh's check survives a squash merge: HEAD's tree is
# committed as one new commit on HEAD's first parent's history (what a squash
# merge keeps), so pageruntime.Commit is no longer an ancestor, and the check
# must still pass. It must fail once ts/ differs from pageruntime.TsTree.
# Run it on a commit where scripts/pageruntime.sh passes.
set -euo pipefail

root="$(git rev-parse --show-toplevel)"
work="$(mktemp -d)"
cleanup() {
  git -C "$root" worktree remove --force "$work/tree" >/dev/null 2>&1 || true
  rm -rf "$work"
}
trap cleanup EXIT

commit="$(sed -n 's/^const Commit = "\([0-9a-f]\{40\}\)"$/\1/p' "$root/go/pageruntime/pageruntime.go")"
base="$(git -C "$root" rev-parse HEAD)"
# A squash keeps the tree, not the branch commits; here HEAD's tree on top of
# the commit before Commit's own ancestry matters: Commit stays out of it.
squash="$(git -C "$root" commit-tree "$base^{tree}" -p "$(git -C "$root" rev-list --max-parents=0 HEAD | tail -1)" -m squash)"
if git -C "$root" merge-base --is-ancestor "$commit" "$squash"; then
  echo "pageruntime-squash-test: setup error, Commit is an ancestor of the simulated squash" >&2
  exit 1
fi

git -C "$root" worktree add --detach --quiet "$work/tree" "$squash"
if ! (cd "$work/tree" && scripts/pageruntime.sh); then
  echo "pageruntime-squash-test: the check failed on a squash of a good tree" >&2
  exit 1
fi

# A ts/ change that main made meanwhile must fail closed.
echo "// changed" >> "$work/tree/ts/src/browser.ts"
git -C "$work/tree" -c user.name=t -c user.email=t@example.invalid commit -q --no-gpg-sign -am "change ts"
if (cd "$work/tree" && scripts/pageruntime.sh) 2>"$work/err"; then
  echo "pageruntime-squash-test: the check passed with ts/ changed after the record" >&2
  exit 1
fi
grep -q "ts/ is no longer tree" "$work/err" || { cat "$work/err" >&2; echo "pageruntime-squash-test: wrong failure" >&2; exit 1; }
echo "pageruntime-squash-test: ok"
