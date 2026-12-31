# Host on Cloudflare Workers

[README](../README.md) · [Remote clients](remote.md) · [Privacy](../SECURITY.md)

This runs the same server on your own Cloudflare account, without ChatGPT Sites. In this standalone mode the personal key is the only identity, so the setup page does not need a ChatGPT sign-in and the server never reads identity headers. Every client, including Meta Muse, Codex CLI, Claude Code and OpenCode, connects to `https://<worker>.workers.dev/mcp` with the key, and `/remote` works as well.

## Plan

Use Workers Paid. Workers Free allows 10 ms of CPU time and 50 subrequests per request, while creating a PDF takes about 17 ms of CPU and listing a library makes two subrequests per document, so most real libraries and every write would fail. See [Cloudflare's limits](https://developers.cloudflare.com/workers/platform/limits/).

## Deploy

Run these commands from a clone of this repository with Node.js 22 or later.

```sh
npx wrangler@4 login
npx wrangler@4 d1 create remarkable-mcp
cp wrangler.example.toml wrangler.toml
```

Put the `database_id` printed by the second command into `wrangler.toml`. That file is ignored by Git, so your deployment details stay out of the repository. Then create the encryption secret without printing it, run the tests and deploy.

```sh
openssl rand -base64 32 | npx wrangler@4 secret put REMARKABLE_KEY
npm ci --ignore-scripts
npm test
npx wrangler@4 deploy
```

Open the printed `workers.dev` address, enter a code from [reMarkable](https://my.remarkable.com/device/browser/connect), choose whether writes are allowed and copy the personal key. It is shown once. Paste the key into the same page later to replace it, disconnect or upload a PDF.

## Update

After each release, pull the new code and deploy again. Keep the same `wrangler.toml` and never replace `REMARKABLE_KEY`, because the stored credentials and keys depend on it.

```sh
git pull
npm ci --ignore-scripts
npm test
npx wrangler@4 deploy
```

Clients see new tools after they request the tool list again, which usually means opening a new chat.
