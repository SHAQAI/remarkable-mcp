# Connect reMarkable to ChatGPT

[README](../README.md) · [Tools](tools.md) · [Local clients](clients.md)

Use a **private ChatGPT Sites project** for ChatGPT web or mobile. The local Node process runs on your computer and cannot be reached by typing a localhost URL into ChatGPT.

**Already connected?** Skip to [step 3](#step-3-test-in-chatgpt). The [Muse setup page](muse.md) creates a key for remote clients. Signing in there does not add a plugin to ChatGPT.

## Step 1. Create your private plugin

Use ChatGPT on the web. This route requires access to Plugin Creator, ChatGPT Sites, private publishing, MCP, a D1 database and runtime secrets. Availability depends on your account and workspace. [OpenAI plugin guide](https://help.openai.com/en/articles/20001256-plugins-in-chatgpt)

1. [Download the v1.4.0 source ZIP](https://github.com/SHAQAI/remarkable-mcp/archive/refs/tags/v1.4.0.zip). This is source code. Attach it to a conversation instead of using **Add ZIP file**, which expects an exported plugin package.
2. Open [Plugins](https://chatgpt.com/plugins), install **Plugin Creator** if prompted and start a chat with `@plugin-creator`.
3. Attach the ZIP, copy the prompt below and send it. Do not include pairing codes, passwords or keys.

```text
Create a private ChatGPT Sites plugin called remarkable from the attached source.
Use worker/main.js and the project build script. Keep the new Site’s own project ID.
Use hosting.example.json for the D1 binding DB and the mcp capability.
Generate 32 cryptographically random bytes encoded in base64 for REMARKABLE_KEY.
Store it as a runtime secret. Never print it, include it in chat or commit it.
Run npm ci --ignore-scripts, npm test and npm run build.
Publish only to my account. Verify tools/list and give me my private pairing page.
If private publishing is unavailable, stop and tell me what is missing.
```

4. Verify the audience is **owner only**. If the required features are missing, use a [supported client](../README.md#choose-your-app). Keep the Site private.

## Step 2. Pair your tablet

1. Open the private pairing page returned by Plugin Creator. Stop if your browser shows a certificate warning.
2. Select **Get a code from reMarkable**. Sign in on [reMarkable’s website](https://my.remarkable.com/device/browser/connect) with your usual account.
3. Return to your private page, enter the eight-character code and select **Pair account**. Wait for confirmation. No personal MCP key is required for this setup.

## Step 3. Test in ChatGPT

1. In [Plugins](https://chatgpt.com/plugins), locate your personal plugin and select **Install** or **Connect** if offered.
2. Start a new chat in the same account and workspace. Type `@` and select **remarkable**.
3. Ask “Check my reMarkable connection and return only the document count.” A count of zero also confirms access. After setup, try the same account on mobile if available.

## First write and read-back

Ask “Send the words Test page to reMarkable as a PDF named Review sample.” Approve the write. Check [your cloud library](https://app.remarkable.com/) and sync the tablet. Add a handwritten note and sync again. Ask “Read my ink on page 1 of Review sample.” A client that supports image tool results can interpret the strokes.

The hosted server exposes writes by default. Keep confirmation prompts enabled. Sending an existing PDF uses **Upload a PDF** on your own private page. The chat tool accepts text only.

## Update a deployment

Changes merged to GitHub do not reach your Site on their own, so republish it after every release. Download the source ZIP of the new [release](https://github.com/SHAQAI/remarkable-mcp/releases), start a chat with `@plugin-creator` in the project that owns the Site and attach the ZIP. Send the prompt below. Keeping the existing project ID, D1 binding and `REMARKABLE_KEY` is what preserves current pairings and personal keys, so never create a new Site or secret for an update.

```text
Update my existing private Site remarkable from the attached source.
Keep the same project ID, the D1 binding DB and the REMARKABLE_KEY secret.
Do not create a new Site or generate a new secret.
Run npm ci --ignore-scripts, npm test and npm run build.
Publish only to my account and keep the audience owner only.
Verify tools/list and tell me the server version.
```

The same Site also serves the `/remote` endpoint for other clients, and the setup page creates the personal keys it accepts. If you upgrade from a deployment whose keys were not created by this source, create a new key on the setup page and update every app that used the old one. Afterward, open a new chat in each client so it asks for the tool list again. If a client still shows the old tools, remove the connector and add it again with the same key. Do not replace the key, because that disconnects every app that uses it.

## Troubleshooting

| Symptom | Check |
| --- | --- |
| No plugin on mobile | Use the same account and workspace, install on web first, then reopen the app. Mobile availability depends on the client and workspace. |
| Old tool names | Republish the updated Site and start a fresh chat. Check the [migration guide](tools.md#preview-tool-names). |
| Access denied or repeated pairing | Confirm owner access, D1 binding, the original secret and the authenticated user ID. Never fix this by making the Site public. |
| Browser certificate warning | Do not continue or enter a code. Ask your network administrator to verify the certificate chain. |
| Missing notes | Sync the notebook, check its exact title and select the correct one-based page number. |

To disconnect, remove the stored credential on the pairing page and revoke the device in your reMarkable account. Uninstalling the plugin alone does not remove its database record. No particular ChatGPT model, quota or billing behavior is guaranteed.

## Public directory

The code is public on GitHub. The ChatGPT installation is private. There is no public ChatGPT directory listing. The [remote setup for Muse and other clients](../README.md#meta-muse) uses ChatGPT sign-in to manage a personal key. That flow is separate from installing this private plugin.

[OpenAI’s plugin guidelines, section 3.5(b)](https://developers.openai.com/plugins/plugin-guidelines) exclude plugins whose primary purpose is to act as an unofficial connector to a third-party service. This project uses an unofficial reMarkable Cloud API via rmapi-js. Publishing the source under MIT does not grant authorization from reMarkable.

Before pursuing a directory listing, establish an officially authorized integration with reMarkable and confirm eligibility with OpenAI. For a hosted submission, the [submission guide](https://developers.openai.com/plugins/deploy/submission) also calls for a verified publisher, a stable HTTPS endpoint and verified domain, supported authentication, a published privacy policy and a dedicated reviewer account with sample data. The current Worker relies on ChatGPT Sites identity. Keep the private Site and its credentials out of any public submission.
