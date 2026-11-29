#!/usr/bin/env bash
# SPDX-License-Identifier: Apache-2.0
#
# Run by ci.yml's pageruntime-refresh job after a push to main. Page-code pull
# requests do not commit the runtime go/pageruntime ships (capsule-viewer#623),
# so this is how a fresh one reaches main. It does nothing unless the merge
# changed ts/ (the recorded pageruntime.TsTree is no longer ts/'s tree).
#
# GitHub rejects a push to main past its required checks (python, js, go and
# pageruntime: "4 of 4 required status checks are expected" even when they
# passed on the commit), so the refresh goes in as a pull request: the commit
# is pushed to the branch bot/pageruntime-refresh, a pull request to main is
# opened (or the open one reused), and ci.yml is dispatched on the branch. A
# push or pull request made with GITHUB_TOKEN starts no workflow, but a
# workflow_dispatch does, and its check runs attach to the branch's head commit,
# which is the pull request's head. Only when the four required checks have
# passed on that exact commit, and ts/ on main is still the tree the refresh was
# built from, is the pull request squash-merged, bound to that head commit. If
# ts/ moved on main meanwhile the next attempt rebuilds from the new main.
# A merge made with GITHUB_TOKEN starts no push workflow on main either, so the
# script then dispatches ci.yml on main for the full check of main's runtime.
#
# Needs GH_TOKEN (the workflow's token: contents write, pull-requests write,
# actions write, checks read), GITHUB_REPOSITORY, and the repository setting
# "Allow GitHub Actions to create and approve pull requests".
set -euo pipefail

root="$(git rev-parse --show-toplevel)"
cd "$root"
attempts="${PAGERUNTIME_REFRESH_ATTEMPTS:-3}"
wait_seconds="${PAGERUNTIME_REFRESH_POLL_SECONDS:-120}"
max_waits="${PAGERUNTIME_REFRESH_MAX_POLLS:-15}"
branch=bot/pageruntime-refresh
required=(python js go pageruntime)
source_go=go/pageruntime/pageruntime.go

recorded_tree() { sed -n 's/^const TsTree = "\([0-9a-f]\{40\}\)"$/\1/p' "$source_go"; }

# Prints ok, failed or pending for the four required checks on a commit.
required_state() {
  local sha="$1" runs name verdict state=ok
  runs="$(gh api --paginate "repos/$GITHUB_REPOSITORY/commits/$sha/check-runs?per_page=100" \
    --jq '.check_runs[] | "\(.name) \(.status) \(.conclusion)"')"
  for name in "${required[@]}"; do
    verdict="$(printf '%s\n' "$runs" | awk -v n="$name" '$1 == n { print $2 " " $3 }' | tail -1)"
    case "$verdict" in
      "completed success") ;;
      "completed "*) echo failed; return ;;
      *) state=pending ;;
    esac
  done
  echo "$state"
}

# Prints the number of the open refresh pull request, opening one if there is none
# (a failed earlier run leaves its pull request open; the branch is reused).
open_pr() {
  local n
  n="$(gh pr list -R "$GITHUB_REPOSITORY" --head "$branch" --base main --state open --json number --jq '.[0].number // empty')"
  if [ -z "$n" ]; then
    gh pr create -R "$GITHUB_REPOSITORY" --head "$branch" --base main \
      --title "build(pageruntime): refresh the shipped runtime" \
      --body "Rebuilt by the push-to-main workflow (scripts/pageruntime-refresh.sh); page-code pull requests do not commit it (#623). Merged by the workflow once python, js, go and pageruntime pass on this head." >/dev/null
    n="$(gh pr list -R "$GITHUB_REPOSITORY" --head "$branch" --base main --state open --json number --jq '.[0].number')"
  fi
  echo "$n"
}

for attempt in $(seq 1 "$attempts"); do
  git fetch --quiet --tags origin main
  git checkout --quiet --detach origin/main
  base="$(git rev-parse HEAD)"
  base_ts="$(git rev-parse HEAD:ts)"
  if [ "$(recorded_tree)" = "$base_ts" ]; then
    echo "pageruntime-refresh: ts/ is unchanged since the recorded runtime at $base; nothing to do"
    exit 0
  fi
  scripts/pageruntime.sh --write
  git add go/pageruntime/evidence-graph.iife.js go/pageruntime/evidence-graph.iife.js.sha256 "$source_go"
  git -c user.name="github-actions[bot]" -c user.email="41898282+github-actions[bot]@users.noreply.github.com" \
    commit --quiet -s -m "build(pageruntime): refresh the shipped runtime at ${base:0:8}" \
    -m "Rebuilt by the push-to-main workflow (scripts/pageruntime-refresh.sh); page-code pull requests do not commit it (#623)."
  sha="$(git rev-parse HEAD)"
  git push --quiet --force origin "HEAD:refs/heads/$branch"
  pr="$(open_pr)"
  gh workflow run ci.yml -R "$GITHUB_REPOSITORY" --ref "$branch"
  echo "pageruntime-refresh: attempt $attempt: refresh $sha on $branch (pull request #$pr), ci.yml dispatched; waiting for ${required[*]}"

  state=pending
  for _ in $(seq 1 "$max_waits"); do
    sleep "$wait_seconds"
    state="$(required_state "$sha")"
    [ "$state" = pending ] || break
  done
  if [ "$state" != ok ]; then
    echo "pageruntime-refresh: the required checks did not pass on $sha ($state); pull request #$pr stays open, main is not changed" >&2
    exit 1
  fi
  git fetch --quiet origin main
  if [ "$(git rev-parse origin/main:ts)" != "$base_ts" ]; then
    echo "pageruntime-refresh: ts/ moved on main while the checks ran; rebuilding on the new main" >&2
    continue
  fi
  if gh pr merge "$pr" -R "$GITHUB_REPOSITORY" --squash --match-head-commit "$sha" \
      --subject "build(pageruntime): refresh the shipped runtime at ${base:0:8} (#$pr)"; then
    echo "pageruntime-refresh: pull request #$pr merged"
    git push --quiet origin --delete "$branch" || true
    git fetch --quiet origin main
    git checkout --quiet --detach origin/main
    scripts/pageruntime.sh --main
    gh workflow run ci.yml -R "$GITHUB_REPOSITORY" --ref main
    exit 0
  fi
  echo "pageruntime-refresh: pull request #$pr was not merged on attempt $attempt; rebuilding on the new main" >&2
done
echo "pageruntime-refresh: gave up after $attempts attempts" >&2
exit 1
