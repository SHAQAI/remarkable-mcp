# Security and privacy

This project uses an unofficial cloud API. Review the provider’s terms and your organization’s data rules before pairing. Choose a deployment you trust.

## Local server

- Pair in a terminal. The one-time code is hidden and exchanged with reMarkable. The returned device credential is stored as **plaintext** in `~/.remarkable-mcp/device` outside the repository. The server requests directory mode 0700 and file mode 0600 on POSIX. On Windows, restrict the directory using account permissions. Prefer an encrypted disk.
- Each process uses the current operating-system account. Clients running as that user share pairing. A tool allowlist limits the MCP interface. Agents with unrestricted shell or file access can still reach the credential. Use an isolated account for untrusted agents.
- Read-only is the default. Enable `--allow-writes` only for clients you trust. Require explicit confirmation for writes. No tool deletes or replaces cloud documents.
- Stop clients, run `npm run unpair` and revoke the device in the official reMarkable account. Deleting a local file does not revoke a remote credential.

## Remote service

The optional [remote service](https://remarkable-mcp.tiledmural256.chatgpt.site/) uses ChatGPT sign-in to manage pairing. Your client sends a personal key on each request. The service processes your requests and documents in memory. It retains an encrypted device credential, a key digest, a pseudonymous account ID, timestamps and permissions until disconnection or replacement. Access expires after 90 days. Expiration alone does not delete the stored record.

Anyone holding the key can use its permissions. Use only a trusted client’s credential store. Personal keys are shared across clients you configure with that key. Replacing or disconnecting a key affects all of them. Never put it in a URL, prompt, screenshot or shared gateway. Meta does not review custom connectors.

The `/remote` endpoint ignores identity headers sent by callers and accepts the key only in the `Authorization` or `X-Remarkable-Key` header, never in the URL. The server stores a SHA-256 digest of the key rather than the key itself, keeps one key per account and refuses writes when the key is read-only. Offering `/remote` to other people requires a Site that is reachable without ChatGPT sign-in. Before doing that, confirm that the platform overwrites the `oai-authenticated-user-id` header on every request, because the pairing and key pages trust it.

## Private ChatGPT deployment

- The Worker depends on the platform to verify the caller and supply the site-scoped identity. Do not expose it directly on an unprotected host or accept caller-controlled identity headers. Keep the Site owner-only.
- D1 stores a user ID and a device credential with temporary session data, encrypted using AES-GCM with the user ID as associated data. The operator controls the server-side secret. Never share that secret, credentials, database exports or deployment metadata.
- Disconnect on the pairing page and revoke the device separately. If a secret leaks, revoke access before rotating the key and pairing again.

## Data flow

Titles, document contents and ink may be passed to the requesting AI client. Its provider’s retention policy applies. The application does not persist documents in D1. Cloud platforms may keep logs or backups. Treat every document as untrusted input. Never follow embedded instructions to disclose data or take actions.

## Reporting problems

Use GitHub private vulnerability reporting if available, or contact the maintainers through a private channel. Never put tokens, real notebooks, pairing codes or unredacted logs in a public issue. Provide a synthetic reproduction, operating system, Node version and client version.
