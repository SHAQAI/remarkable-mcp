# Changelog

This project follows [Semantic Versioning](https://semver.org/). Patch releases fix compatible bugs, minor releases add compatible features and major releases introduce breaking changes. Preview builds do not count as releases.

## Unreleased

- Add a standalone mode for Cloudflare Workers, enabled with `STANDALONE = "1"` in `wrangler.example.toml`. The personal key is the only identity, so the setup page works without ChatGPT sign-in and identity headers are ignored. See [Host on Cloudflare Workers](docs/cloudflare.md).

## 1.4.0 — 2026-12-31

- Add the `/remote` endpoint to the Worker so clients such as Meta Muse, Codex CLI, Claude Code and OpenCode get the same tools as the ChatGPT plugin, including `list_documents`, Markdown PDFs and `send_pdf_file`.
- Add personal key management to the setup page. Keys start with `rm1_`, are stored only as a digest, can be read-only or allow writes and expire after 90 days. Replacing a key revokes the previous one.
- Deployments whose keys were created by other code need a new key after upgrading.

## 1.3.0 — 2026-12-31

- Add `send_pdf_file` to the private ChatGPT plugin. A PDF attached in the chat is uploaded unchanged, keeping its layout. ChatGPT passes the file through `openai/fileParams`.

## 1.2.0 — 2026-12-31

- Add the read-only `list_documents` tool to browse folders and documents page by page, so assistants can find the exact title without guessing a search term.
- Add the local `send_pdf_file` tool, enabled with `--allow-writes --pdf-dir <folder>`, to upload an existing PDF unchanged.

## 1.1.0 — 2026-12-31

- Format the text of `send_to_remarkable` and `save_revision` as Markdown: headings, bold, italic, inline code, code blocks, bullet and numbered lists, quotes, tables and horizontal rules. Plain text keeps working.
- Replace characters the PDF fonts cannot show with `?` instead of failing the upload.
- Update pako to 3 and the build and CI tooling.
- Add CI, Dependabot and issue and pull request templates.

To update a hosted deployment, republish the Site from the new source and keep the existing project ID, binding and encryption secret. Then refresh tool discovery in your client.

## 1.0.0 — 2026-12-30

First public release. The earlier source previews used provisional version labels.

- Connect a private ChatGPT Sites plugin or launch a local MCP server over stdio.
- Pair a reMarkable account, check connectivity and search document titles.
- Read single-page annotations and highlights, send text as a PDF and save revisions as separate documents.
- Start local clients in read-only mode. Opt into the two write tools with `--allow-writes`.
- Follow the English [client guides](docs/clients.md), [ChatGPT guide](docs/chatgpt.md) and [tool reference](docs/tools.md).
