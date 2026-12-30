# remarkable MCP

**First public release · 1.0.0** · [Release notes](CHANGELOG.md)

Send a draft to your reMarkable, mark it up by hand, and ask your AI assistant to read the annotations. Save the revised text as a separate PDF while keeping the annotated original.

[ChatGPT](docs/chatgpt.md) · [Codex](docs/clients.md#codex) · [OpenCode](docs/clients.md#opencode) · [All clients](docs/clients.md) · [Tool reference](docs/tools.md) · [Security](SECURITY.md)

Independent, MIT-licensed software. Uses the unofficial reMarkable Cloud API through [rmapi-js](https://github.com/erikbrinkman/rmapi-js). No affiliation with reMarkable or OpenAI.

## Choose a setup

| Where you work | Install | How it connects |
| --- | --- | --- |
| ChatGPT on the web or phone | [Create your own private plugin](docs/chatgpt.md) | ChatGPT Sites hosts the server and pairing page. |
| Codex CLI, OpenCode, Claude Code | [Start locally](#local-quickstart) | Your client launches Node.js over standard input and output (stdio). |
| Claude Desktop, Cursor, VS Code, Gemini CLI, Cline, Zed, Devin Local | [Start locally](#local-quickstart), then [configure your client](docs/clients.md) | Use the same local installation across clients on one machine. |

Each installation uses your own reMarkable account. This repository provides source code. There is no shared pairing service, public MCP endpoint or one-click directory installation.

## Local quickstart

Download the [1.0.0 source ZIP](https://remarkable-mcp-source.tiledmural256.chatgpt.site/remarkable-mcp-1.0.0.zip) and extract it, or use the Git commands below once the tag is available. If you use the ZIP, start at `npm ci` in the extracted folder.

Install [Node.js](https://nodejs.org/) 22 or 24, npm and Git. Run these commands in a terminal on the computer that runs your MCP client.

```sh
git clone --branch v1.0.0 https://github.com/SHAQAI/remarkable-mcp.git
cd remarkable-mcp
npm ci --ignore-scripts
npm run pair
```

Open [the official pairing page](https://my.remarkable.com/device/browser/connect). Sign in with your usual account, including Google if applicable. Paste the eight-character code into the hidden **terminal prompt** and press Enter. Keep the code out of chats, shell commands and configuration files.

Choose **one** command below from the repository root in Bash or zsh. Each command registers the same read-only server. [Windows and other clients](docs/clients.md) have separate examples.

```sh
# Codex CLI
codex mcp add remarkable -- node "$PWD/local/server.mjs" serve

# OpenCode
opencode mcp add remarkable -- node "$PWD/local/server.mjs" serve

# Claude Code
claude mcp add --transport stdio --scope user remarkable -- node "$PWD/local/server.mjs" serve
```

Restart your client and ask **“Use remarkable to check my cloud connection.”** A successful call reports a count without revealing document titles. Pairing alone does not register a server.

**To send or revise PDFs**, append `--allow-writes` after `serve` in the launch command. If already registered, edit the existing entry and restart the client. Keep per-call approvals enabled. The flag applies only to local clients. ChatGPT Sites exposes all five tools.

## Try a review cycle

1. **Send** — “Send these three meeting decisions to my reMarkable as a PDF titled Design review.”
2. **Annotate** — Write on page 1 of the tablet and let it sync over Wi-Fi.
3. **Read** — “Read page 1 of Design review. List the handwritten changes and flag anything unclear. Wait before saving.”
4. **Revise** — “Apply the approved edits to the full draft in this chat. Save it as Design review revised and keep the original.”

A vision-capable assistant interprets the returned ink image. For scanned PDFs or complex layouts, attach the original to the conversation. Revisions use the supplied text and a fresh layout.

## Tools

| Tool | Purpose | Local default |
| --- | --- | --- |
| `connection_status` | Check cloud access | Enabled |
| `search_documents` | Find up to 20 titles by substring | Enabled |
| `read_annotations` | Get a page’s ink, highlights and available source lines | Enabled |
| `send_to_remarkable` | Generate a PDF from text and verify its cloud entry | Opt-in |
| `save_revision` | Create a new PDF under a different title | Opt-in |

There are no delete, overwrite or arbitrary file-reading tools. The private Sites page also accepts existing PDFs up to 8 MB. A cloud entry confirms upload. Check the tablet separately for physical sync.

## Before you rely on it

- A cloud upload worked with a free account during development. Cloud retention, firmware and API changes can affect availability. See [reMarkable’s subscription guidance](https://support.remarkable.com/s/article/Using-reMarkable-without-a-subscription).
- Text PDFs use Helvetica and support Latin text. Emoji and many non-Latin scripts are unsupported. Ink rendering targets a 1404 × 1872 canvas.
- A local device credential is stored in your home directory. Read [Security and privacy](SECURITY.md) before pairing on a shared machine.
- Using an early preview? See the [tool migration table](docs/tools.md#preview-tool-names). Your existing hosted plugin stays on its deployed version until you redeploy it.

[Installation troubleshooting](docs/clients.md#troubleshooting) · [Development and tests](CONTRIBUTING.md) · [Changelog](CHANGELOG.md) · [MIT license](LICENSE)
