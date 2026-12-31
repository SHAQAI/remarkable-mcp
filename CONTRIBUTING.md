# Contributing

Use Node.js 22 or 24, npm and Bash. Windows contributors can use WSL for the build scripts. Keep production credentials and private documents out of development.

```sh
npm ci --ignore-scripts
npm test
npm run build
npm audit --omit=dev
```

Tests use synthetic fixtures and a temporary home. They cover hosted routing, origin checks, PDF generation and text extraction, duplicate handling, visible strokes, highlights, invalid inputs, local MCP negotiation and write restrictions. Running the tests requires no account. A successful build writes `dist/server/index.js`. For a private deployment, follow [the Sites guide](docs/chatgpt.md).

## Code map

| Path | Responsibility |
| --- | --- |
| local/server.mjs | Pairing, local credential file, stdio transport and write opt-in |
| worker/tools.js | Shared schemas, validation, search, PDF generation and uploads |
| worker/notes.js | Page lookup, highlight extraction and ink rendering |
| worker/index.js | Sites authentication boundary, encrypted D1 records and HTTP routing |
| worker/index.html | Private pairing and PDF upload interface |
| check.mjs, local/test.mjs | Synthetic hosted and local protocol tests |

Keep changes focused. Add tests for each new behavior and update the [tool reference](docs/tools.md) and client examples when schemas change. State which clients you ran and which you checked against documentation. Use fictional titles and generated fixtures. Review the staged diff and lockfile before opening a pull request. Never commit build outputs, editor settings with absolute paths, private deployment IDs or authentication material.

## Releasing

Open a pull request that bumps `version` in `package.json` and `package-lock.json`, adds a matching `## x.y.z` entry to `CHANGELOG.md` and updates the source ZIP links. After it merges, the owner runs the **Release** workflow from the Actions tab on `main` with the same version. The workflow checks that the version, changelog and tag are consistent, runs the tests and publishes the tag and release with the source ZIP attached. Hosted deployments are republished manually, as described in the [ChatGPT guide](docs/chatgpt.md#update-a-deployment).
