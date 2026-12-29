set -eu
node_modules/.bin/esbuild worker/index.js --bundle --platform=browser --format=esm --loader:.html=text --outfile=dist-test.mjs
node check.mjs
