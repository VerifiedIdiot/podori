#!/bin/sh
# Build the skills-only ZIP for directories that take an upload.
# It reads only committed files, so commit before you run it.
set -eu
out=${1:?usage: package-skills.sh OUTPUT.zip}
git -C "$(dirname "$0")/.." archive --format=zip HEAD \
  plugin.json LICENSE README.md README.en.md podori.png skills > "$out"
