# remarkable MCP

Send a draft to your reMarkable, mark it up by hand and ask your AI assistant to read your notes. Save a revised PDF without changing the original.

[Release 1.0.0](https://github.com/SHAQAI/remarkable-mcp/releases/tag/v1.0.0) · [Tool reference](docs/tools.md) · [Privacy and security](SECURITY.md) · [MIT license](LICENSE)

## Choose your app

**Start with one row.** Each guide explains where to click or run commands, which key to use and how to verify the connection.

| App | Setup guide | Where to start |
| --- | --- | --- |
| ChatGPT | [Create or use a private plugin](docs/chatgpt.md) | ChatGPT web · Plugin Creator and Sites access required for setup |
| Meta Muse | [Add a custom connector](docs/muse.md) | Browser and Muse chat · no terminal |
| Codex CLI | [Connect by URL](docs/remote.md) · [Local option](docs/clients.md#codex) | Terminal on your computer or VPS |
| Claude Code | [Connect by URL](docs/remote.md) · [Local option](docs/clients.md#claude-code) | Terminal on your computer or VPS |
| OpenCode | [Connect by URL](docs/remote.md) · [Local option](docs/clients.md#opencode) | Terminal on your computer or VPS |
| Claude Desktop | [Configure the desktop app](docs/clients.md#claude-desktop) | Settings → Developer → Edit Config |
| Cursor, Gemini CLI, Cline, VS Code, Zed and Devin Local | [Client-specific instructions](docs/clients.md) | Local installation and client settings |
| Other HTTP clients | [Endpoint and authentication](docs/remote.md#other-clients) | Streamable HTTP and a secure header |

## ChatGPT

1. **Open [Plugins](https://chatgpt.com/plugins)** in a desktop browser. If you already have the personal plugin, skip to step 3.
2. **Create your own private plugin** using the [source ZIP and copyable setup prompt](docs/chatgpt.md#step-1-create-your-private-plugin). Pair reMarkable on the private page ChatGPT creates for you.
3. **Start a new chat**, select `@remarkable` and ask for the document count. [Troubleshooting](docs/chatgpt.md#troubleshooting)

## Meta Muse

1. **[Sign in to manage your key](https://remarkable-mcp.tiledmural256.chatgpt.site/)**. ChatGPT verifies your identity on the setup page. Muse is where you will use the key.
2. **Pair reMarkable.** Enter the eight-character code on the setup page. For PDF uploads, check **Allow creating PDFs and saving revisions**. Select **Pair and create key** and save the personal key.
3. **Add it in Muse.** Select **Copy Muse instructions** on the setup page. Send those instructions in Muse. Select **Connect → Continue**, paste your saved key in the secure **API key** field and select **Add**. [Full Muse guide](docs/muse.md)

## Remote clients

1. **[Get a personal key](https://remarkable-mcp.tiledmural256.chatgpt.site/)** or reuse your saved key. Replacing it disconnects apps that use the previous key.
2. **[Load it in your terminal](docs/remote.md#step-2-load-the-key-in-your-terminal)** and run the registration command for [Codex](docs/remote.md#codex-cli), [Claude Code](docs/remote.md#claude-code) or [OpenCode](docs/remote.md#opencode).
3. **Launch your client in that terminal** and ask “Use remarkable to check my connection. Return only the document count.”

> **Keep credentials out of chat.** The eight-character code pairs a device. The personal key beginning with `rm1_` authorizes remote clients. Neither is an Arcade API key. Arcade is optional.

## Local quickstart

Use this route only if you want to run the MCP server yourself. Remote users can skip to [Try a review cycle](#try-a-review-cycle).

### 1. Install and pair once

Download the [1.0.0 source ZIP](https://github.com/SHAQAI/remarkable-mcp/archive/refs/tags/v1.0.0.zip) and extract it, or use the Git commands below. If you use the ZIP, start at `npm ci` in the extracted folder.

Install [Node.js](https://nodejs.org/) 22 or 24, npm and Git. Run these commands in a terminal on the computer that runs your MCP client.

```sh
git clone --branch v1.0.0 https://github.com/SHAQAI/remarkable-mcp.git
cd remarkable-mcp
npm ci --ignore-scripts
npm run pair
```

Open [the official pairing page](https://my.remarkable.com/device/browser/connect). Sign in with your usual account, including Google if applicable. Paste the eight-character code into the hidden **terminal prompt** and press Enter. Keep the code out of chats, shell commands and configuration files.

### 2. Register your client

Open the [local client guide](docs/clients.md) and follow the section for your app. Choose read-only access or explicitly enable PDF creation with `--allow-writes`.

### 3. Verify access

Restart the client and ask it to check the reMarkable connection. [Troubleshoot local setup](docs/clients.md#troubleshooting).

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

Independent software using the unofficial reMarkable Cloud API via [rmapi-js](https://github.com/erikbrinkman/rmapi-js). No affiliation with reMarkable, Meta, Anthropic or OpenAI.
