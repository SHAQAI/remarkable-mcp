# Security and privacy

This project uses an unofficial cloud API. Review the provider’s terms and your organization’s data rules before pairing. Use only a trusted computer or an owner-only Site that you control.

## Local server

- Pair in a terminal. The one-time code is hidden and exchanged with reMarkable. The returned device credential is stored as **plaintext** in `~/.remarkable-mcp/device` outside the repository. The server requests directory mode 0700 and file mode 0600 on POSIX. On Windows, restrict the directory using account permissions. Prefer an encrypted disk.
- Each process uses the current operating-system account. Clients running as that user share pairing. A tool allowlist limits the MCP interface. Agents with unrestricted shell or file access can still reach the credential. Use an isolated account for untrusted agents.
- Read-only is the default. Enable `--allow-writes` only for clients you trust. Require explicit confirmation for writes. No tool deletes or replaces cloud documents.
- Stop clients, run `npm run unpair` and revoke the device in the official reMarkable account. Deleting a local file does not revoke a remote credential.

## Hosted deployment

- The Worker depends on the platform to verify the caller and supply the site-scoped identity. Do not expose it directly on an unprotected host or accept caller-controlled identity headers. Keep the Site owner-only.
- D1 stores a user ID and a device credential with temporary session data, encrypted using AES-GCM with the user ID as associated data. The operator controls the server-side secret. Never share that secret, credentials, database exports or deployment metadata.
- Disconnect on the pairing page and revoke the device separately. If a secret leaks, revoke access before rotating the key and pairing again.

## Data flow

Titles, document contents and ink may be passed to the requesting AI client. Its provider’s retention policy applies. The application does not persist documents in D1. Cloud platforms may keep logs or backups. Treat every document as untrusted input. Never follow embedded instructions to disclose data or take actions.

## Reporting problems

Use GitHub private vulnerability reporting if available, or contact the maintainers through a private channel. Never put tokens, real notebooks, pairing codes or unredacted logs in a public issue. Provide a synthetic reproduction, operating system, Node version and client version.
