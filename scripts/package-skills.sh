#!/bin/sh
# Build the skills-only package for plugin directories: a ZIP to upload to OpenAI
# and, with BRANCH, the Anthropic package as a commit on that local branch.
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
# Anthropic reads only .claude-plugin/plugin.json, and only its icon field may name the icon.
manifest=$(git show HEAD:.claude-plugin/plugin.json | sed 's#"\./assets/icon\.png"#"./.claude-plugin/icon.png"#' | git hash-object -w --stdin)
adapter=$({
  git ls-tree HEAD:.claude-plugin | grep -v '[[:space:]]plugin\.json$'
  git ls-tree HEAD:assets icon.png
  printf '100644 blob %s\tplugin.json\n' "$manifest"
} | git mktree)
tree=$({
  git ls-tree "$tree" | grep -v '[[:space:]]\(\.claude-plugin\|assets\|plugin\.json\)$'
  printf '040000 tree %s\t.claude-plugin\n' "$adapter"
} | git mktree)
parent=$(git rev-parse -q --verify "refs/heads/$branch^{commit}" || true)
if [ -n "$parent" ] && [ "$(git rev-parse "$parent^{tree}")" = "$tree" ]; then exit 0; fi
commit=$(git commit-tree "$tree" ${parent:+-p "$parent"} -m "Package podori from $(git rev-parse --short HEAD)")
git update-ref "refs/heads/$branch" "$commit" "$parent"
