# Remote MCP setup

[Codex CLI](#codex-cli) · [Claude Code](#claude-code) · [OpenCode](#opencode) · [Other clients](#other-clients) · [Meta Muse](muse.md) · [ChatGPT](chatgpt.md) · [Update a deployment](chatgpt.md#update-a-deployment)

Use the hosted server without cloning this repository or installing Node.js. Install your chosen AI client first. If you prefer to run the server yourself, see [local setup](../README.md#local-quickstart).

## Step 1. Get your personal key

1. Open the [pairing page](https://remarkable-mcp.tiledmural256.chatgpt.site/). Select **Sign in to manage my key**. ChatGPT verifies your identity on the setup page, even for other clients.
2. Select **Get a code from reMarkable**. Sign in, copy the eight-character code, then return to the setup page and enter it under **One-time pairing code**.
3. Check **Allow creating PDFs and saving revisions** for write access or leave it unchecked for read-only access.
4. Select **Pair and create key** and **Copy personal key**. Save the `rm1_` key in a password manager. It is shown once.

Already paired? Reuse your saved key. Replacing it invalidates the previous key in every app. Personal keys expire after 90 days. [Review the data flow](../SECURITY.md#remote-service).

## Step 2. Load the key in your terminal

Open Terminal on macOS or Linux, or PowerShell 7 on Windows. Use the machine where the client runs. For a VPS, open the terminal there. Any directory works for user-wide configuration.

**Bash or zsh** — run this line, paste the personal key when prompted and press Enter.

```sh
printf 'Personal MCP key: ' && read -rs REMARKABLE_MCP_KEY && export REMARKABLE_MCP_KEY && printf '\n'
```

**PowerShell 7**

```powershell
$env:REMARKABLE_MCP_KEY = Read-Host "Personal MCP key" -MaskInput
```

The value lasts for this terminal session. Repeat step 2 in a new terminal or configure your password manager to supply it. Only launch trusted programs from this shell. Never paste the key into chat or put it in a repository.

## Step 3. Register one client

Choose one command. Run it in the same terminal. The commands reference the variable by name. If a local server named `remarkable` already exists, edit its entry or choose a distinct name such as `remarkable-remote`.

### Codex CLI

```sh
codex mcp add remarkable --url https://remarkable-mcp.tiledmural256.chatgpt.site/remote --bearer-token-env-var REMARKABLE_MCP_KEY
```

### OpenCode

```sh
opencode mcp add remarkable --global --url https://remarkable-mcp.tiledmural256.chatgpt.site/remote --header 'X-Remarkable-Key={env:REMARKABLE_MCP_KEY}'
```

### Claude Code

```sh
claude mcp add --transport http --scope user remarkable https://remarkable-mcp.tiledmural256.chatgpt.site/remote --header 'Authorization: Bearer ${REMARKABLE_MCP_KEY}'
```

## Step 4. Check the connection

| Client | Check registration | Start in this terminal | Reference |
| --- | --- | --- | --- |
| Codex CLI | `codex mcp get remarkable` | `codex` | [OpenAI](https://developers.openai.com/codex/mcp/) |
| Claude Code | `claude mcp list` | `claude` | [Anthropic](https://code.claude.com/docs/en/mcp) |
| OpenCode | `opencode mcp list` | `opencode` | [OpenCode](https://opencode.ai/docs/mcp-servers/) |

Ask **“Use remarkable to run connection_status. Return only the document count.”** Tool discovery is public. A successful account check confirms the key works.

- **401 or missing key** — repeat step 2, then launch the client from that same terminal. Check the key has not expired or been replaced.
- **Unknown command or flag** — check your client's version and the linked reference. Some clients use different configuration formats.
- **Only three tools** — the key is read-only. Changing permissions requires replacing the key and updating all apps that use it.
- **Upload timed out** — search for the title before repeating a write.

## Other clients

Use these settings in a client that supports Streamable HTTP and protected headers.

| Field | Value |
| --- | --- |
| Server name | `remarkable` |
| Server URL | `https://remarkable-mcp.tiledmural256.chatgpt.site/remote` |
| Authentication | Bearer token with your personal key, or a secure `X-Remarkable-Key` header |
| Test | `connection_status` |

If the client only supports OAuth, use a supported local integration where available. [Claude Desktop instructions](clients.md#claude-desktop) use the local server. The private ChatGPT plugin pairs separately. The v1.0.0 source archive contains the local server and private plugin. The remote service is deployed separately.
