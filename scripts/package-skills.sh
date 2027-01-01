#!/bin/sh
# Build the skills-only package for plugin directories: a ZIP to upload to OpenAI
# and, with BRANCH, the Anthropic package as a commit on that local branch.
# The Anthropic package has documents only: no podori-cve and no programs.
# It leaves out podori-sandbox, which does nothing without the separate MCP server.
# It reads only committed files, so commit before you run it. It never pushes.
# With --openai URL, the ZIP also connects to the criteria MCP server at URL and
# carries the review details in listing/openai.json. URL must be the deployed server.
set -eu
url=
if [ "${1:-}" = --openai ]; then
  url=${2:?usage: package-skills.sh --openai https://HOST/mcp OUTPUT.zip}
  shift 2
fi
out=${1:?usage: package-skills.sh [--openai URL] OUTPUT.zip [BRANCH]}
branch=${2:-}
[ -z "$url" ] || [ -z "$branch" ] || { echo 'The branch package has no MCP server. Do not use BRANCH with --openai.' >&2; exit 1; }
case $out in /*) ;; *) out=$PWD/$out ;; esac
cd "$(dirname "$0")/.."

skills=$(git ls-tree HEAD:skills | grep -v '[[:space:]]podori-sandbox$' | git mktree)
tree=$({
  printf '040000 tree %s\tskills\n' "$skills"
  git ls-tree HEAD .claude-plugin LICENSE PRIVACY.md assets plugin.json
  git ls-tree HEAD listing/README.md | sed 's#listing/##'
} | git mktree)
if [ -n "$url" ]; then
  json=$(git show HEAD:scripts/openai-package.mjs | node --input-type=module - mcp.json "$url")
  mcp=$(printf '%s\n' "$json" | git hash-object -w --stdin)
  json=$(git show HEAD:scripts/openai-package.mjs | node --input-type=module - plugin.json "$url")
  manifest=$(printf '%s\n' "$json" | git hash-object -w --stdin)
  tree=$({
    git ls-tree "$tree" | grep -v '[[:space:]]plugin.json$'
    printf '100644 blob %s\tmcp.json\n100644 blob %s\tplugin.json\n' "$mcp" "$manifest"
  } | git mktree)
fi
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
  git ls-tree "$tree" | grep -v '[[:space:]]\(\.claude-plugin\|assets\|plugin\.json\|PRIVACY\.md\)$'
  printf '040000 tree %s\t.claude-plugin\n' "$adapter"
} | git mktree)
# anthropic-package.mjs replaces the code cases with summaries in words, removes podori-cve, all programs and the addresses in the manifest, and replaces shell blocks, web addresses and other text that the directory refuses. If a text to replace is missing, stop.
tree=$(git show HEAD:scripts/anthropic-package.mjs | node --input-type=module - "$tree")
parent=$(git rev-parse -q --verify "refs/heads/$branch^{commit}" || true)
if [ -n "$parent" ] && [ "$(git rev-parse "$parent^{tree}")" = "$tree" ]; then exit 0; fi
commit=$(git commit-tree "$tree" ${parent:+-p "$parent"} -m "Package podori from $(git rev-parse --short HEAD)")
git update-ref "refs/heads/$branch" "$commit" "$parent"
