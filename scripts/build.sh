#!/usr/bin/env bash
set -euo pipefail

project_root=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
dist_root="$project_root/dist"

rm -rf "$dist_root"
mkdir -p "$dist_root/server" "$dist_root/.openai"
node_modules/.bin/esbuild worker/main.js --bundle --platform=browser --format=esm --loader:.html=text --outfile=dist/server/index.js --minify
if [[ -f .openai/hosting.json ]]; then cp .openai/hosting.json dist/.openai/hosting.json; fi

echo "Built $dist_root"
