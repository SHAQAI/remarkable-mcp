# remarkable MCP

Send a PDF to your reMarkable, mark it up by hand, then ask your AI assistant to read your notes and save a revised copy.

[![CI](https://github.com/SHAQAI/remarkable-mcp/actions/workflows/ci.yml/badge.svg)](https://github.com/SHAQAI/remarkable-mcp/actions/workflows/ci.yml)

[Tools](docs/tools.md) · [Update a deployment](docs/chatgpt.md#update-a-deployment) · [Host on Cloudflare](docs/cloudflare.md) · [Privacy](SECURITY.md) · [Releases](https://github.com/SHAQAI/remarkable-mcp/releases) · [MIT](LICENSE)

## Choose your app

<details>
<summary><strong>ChatGPT</strong> · Private plugin</summary>

1. Open [Plugins](https://chatgpt.com/plugins) on the web and start a chat with **Plugin Creator**. This requires access to ChatGPT Sites and private publishing.
2. Attach the [source ZIP](https://github.com/SHAQAI/remarkable-mcp/archive/refs/tags/v1.4.0.zip) and send the [setup prompt](docs/chatgpt.md#step-1-create-your-private-plugin).
3. Pair on your private page, then select **@remarkable** in a new chat.
4. After each new release, [republish your Site](docs/chatgpt.md#update-a-deployment). Merging or downloading new code does not update it by itself.

</details>

<a id="meta-muse"></a>
<details>
<summary><strong>Meta Muse</strong> · Custom connector</summary>

1. [Create a personal key](https://remarkable-mcp.tiledmural256.chatgpt.site/). ChatGPT handles sign-in. Enable PDF creation if you want to send documents.
2. Click **Copy Muse instructions** and send those instructions in [Muse](https://muse.ai/).
3. Select **Connect → Continue**, paste your saved `rm1_` key into **API key**, then select **Add**. Keep the key out of chat.

[Full Muse walkthrough](docs/muse.md)

</details>

<a id="remote-clients"></a>
<details>
<summary><strong>Codex CLI · Claude Code · OpenCode</strong> · Remote</summary>

1. [Get a personal key](https://remarkable-mcp.tiledmural256.chatgpt.site/) or reuse yours.
2. [Load it as REMARKABLE_MCP_KEY](docs/remote.md#step-2-load-the-key-in-your-terminal) in your terminal.
3. Run **one** command below, then start your client in the same terminal.

**Codex CLI**

```sh
codex mcp add remarkable --url https://remarkable-mcp.tiledmural256.chatgpt.site/remote --bearer-token-env-var REMARKABLE_MCP_KEY
```

**Claude Code**

```sh
claude mcp add --transport http --scope user remarkable https://remarkable-mcp.tiledmural256.chatgpt.site/remote --header 'Authorization: Bearer ${REMARKABLE_MCP_KEY}'
```

**OpenCode**

```sh
opencode mcp add remarkable --global --url https://remarkable-mcp.tiledmural256.chatgpt.site/remote --header 'X-Remarkable-Key={env:REMARKABLE_MCP_KEY}'
```

[Other HTTP clients](docs/remote.md#other-clients) · [Troubleshooting](docs/remote.md#step-4-check-the-connection)

</details>

<a id="local-quickstart"></a>
<details>
<summary><strong>Claude Desktop · Cursor · VS Code · Gemini CLI · More</strong> · Local</summary>

1. With Node.js 22 or 24 and Git installed, run these commands on the machine that runs your client.

```sh
git clone --branch v1.4.0 https://github.com/SHAQAI/remarkable-mcp.git
cd remarkable-mcp
npm ci --ignore-scripts
npm run pair
```

2. Enter the [eight-character reMarkable code](https://my.remarkable.com/device/browser/connect) at the terminal prompt.
3. Configure [Claude Desktop](docs/clients.md#claude-desktop), [Cursor or Gemini CLI](docs/clients.md#cursor-gemini-cli-and-cline), [VS Code](docs/clients.md#vs-code-with-github-copilot) or [another client](docs/clients.md). Add `--allow-writes` to enable PDF creation.

</details>

## Try it

> Check my reMarkable connection and return only the document count.

> Read my handwritten notes on page 1 of “Design review” and suggest edits.

Independent project using the unofficial reMarkable Cloud API via [rmapi-js](https://github.com/erikbrinkman/rmapi-js).

Not affiliated with, endorsed by or sponsored by reMarkable AS. reMarkable is a trademark of its owner. The unofficial cloud API may change or stop working without notice.
