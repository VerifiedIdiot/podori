#!/bin/sh
# Build the skills-only package for plugin directories: a ZIP to upload and,
# with BRANCH, the same files as a commit on that local branch.
# It leaves out podori-sandbox, which does nothing without the separate MCP server.
# It reads only committed files, so commit before you run it. It never pushes.
set -eu
out=${1:?usage: package-skills.sh OUTPUT.zip [BRANCH]}
branch=${2:-}
case $out in /*) ;; *) out=$PWD/$out ;; esac
cd "$(dirname "$0")/.."

skills=$(git ls-tree HEAD:skills | grep -v '[[:space:]]podori-sandbox$' | git mktree)
tree=$({
  printf '040000 tree %s\tskills\n' "$skills"
  git ls-tree HEAD .claude-plugin LICENSE PRIVACY.md assets plugin.json
  git ls-tree HEAD listing/README.md | sed 's#listing/##'
} | git mktree)
date=$(git log -1 --format=%cI)
git archive --format=zip --mtime="$date" -o "$out" "$tree"

[ -n "$branch" ] || exit 0
parent=$(git rev-parse -q --verify "refs/heads/$branch^{commit}" || true)
if [ -n "$parent" ] && [ "$(git rev-parse "$parent^{tree}")" = "$tree" ]; then exit 0; fi
commit=$(git commit-tree "$tree" ${parent:+-p "$parent"} -m "Package podori from $(git rev-parse --short HEAD)")
git update-ref "refs/heads/$branch" "$commit" "$parent"
