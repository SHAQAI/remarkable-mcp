# Connect reMarkable to ChatGPT

[README](../README.md) · [Tools](tools.md) · [Local clients](clients.md)

Use a **private ChatGPT Sites project** for ChatGPT web or mobile. The local Node process runs on your computer and cannot be reached by typing a localhost URL into ChatGPT.

## Public directory

The code is public on GitHub. The ChatGPT installation is private. There is no public directory listing or shared sign-in endpoint.

[OpenAI’s plugin guidelines, section 3.5(b)](https://developers.openai.com/plugins/plugin-guidelines) exclude plugins whose primary purpose is to act as an unofficial connector to a third-party service. This project uses an unofficial reMarkable Cloud API via rmapi-js. Publishing the source under MIT does not grant authorization from reMarkable.

Before pursuing a directory listing, establish an officially authorized integration with reMarkable and confirm eligibility with OpenAI. For a hosted submission, the [submission guide](https://developers.openai.com/plugins/deploy/submission) also calls for a verified publisher, a stable HTTPS endpoint and verified domain, supported authentication, a published privacy policy and a dedicated reviewer account with sample data. The current Worker relies on ChatGPT Sites identity. Keep the private Site and its credentials out of any public submission.

## Already have a private plugin?

Open a new chat in the same account and workspace. Type `@`, choose your plugin and ask it to check the connection. If it is missing, open [Plugins](https://chatgpt.com/plugins), look under your personal plugins and choose **Install** or **Connect** if offered. The name depends on what you called the project. Skip deployment if the existing version meets your needs.

## Create your own installation

You need access to Plugin Creator, ChatGPT Sites, private publishing, MCP, a D1 database and runtime secrets. Managed workspaces can restrict these features. Check [OpenAI’s plugin guide](https://help.openai.com/en/articles/20001256-plugins-in-chatgpt) and [MCP setup](https://developers.openai.com/codex/mcp/). Use a desktop browser for setup.

1. [Download the source ZIP](https://github.com/SHAQAI/remarkable-mcp/archive/refs/tags/v1.0.0.zip) or clone the repository. Review the code. Attach the source ZIP to a new conversation with **@Plugin Creator**. Never attach credentials, a home directory or a database dump.
2. Use the following request. Review the proposed permissions and confirm that the audience is owner-only.

> Create a private ChatGPT Sites plugin called remarkable from the attached source. Use the existing Worker ESM implementation in worker/main.js and the project’s build script. Keep the new Site’s own project ID. Use hosting.example.json for the D1 binding DB and the mcp capability. Configure REMARKABLE_KEY as a secret using 32 cryptographically random bytes encoded in base64. Generate it in the runtime setup and never print it or commit it. Run npm ci --ignore-scripts, npm test and npm run build. Publish privately, check tools/list and give me the private pairing page. Keep all user data and secrets out of the source.

3. Verify the setup before entering a code. The built entry is `dist/server/index.js`. The Site manifest is `.openai/hosting.json`. Its ID must belong to your project. The server needs an authenticated Site identity. Keep the secret stable across deployments. If a capability is unavailable, use [local stdio](clients.md) in a supported client instead.
4. Open your private Site while signed into ChatGPT. Choose **Get a code from reMarkable**. Sign in at [my.remarkable.com](https://my.remarkable.com/device/browser/connect). Google sign-in happens there. Return to your private Site, paste the code and select **Pair account**. Stop if Chrome shows a certificate warning.
5. Install the personal plugin if prompted. Start a fresh chat, select it with `@` and request a connection check. You should see a count. Ask it to find a known title before testing a write.

## First write and read-back

Ask “Send the words Test page to reMarkable as a PDF named Review sample.” Approve the write. Check [your cloud library](https://app.remarkable.com/) and sync the tablet. Add a handwritten note and sync again. Ask “Read my ink on page 1 of Review sample.” A client that supports image tool results can interpret the strokes.

The hosted server exposes writes by default. Keep confirmation prompts enabled. Sending an existing PDF uses **Upload a PDF** on your own private page. The chat tool accepts text only.

## Troubleshooting

| Symptom | Check |
| --- | --- |
| No plugin on mobile | Use the same account and workspace, install on web first, then reopen the app. Mobile availability depends on the client and workspace. |
| Old tool names | Republish the updated Site and start a fresh chat. Check the [migration guide](tools.md#preview-tool-names). |
| Access denied or repeated pairing | Confirm owner access, D1 binding, the original secret and the authenticated user ID. Never fix this by making the Site public. |
| Browser certificate warning | Do not continue or enter a code. Ask your network administrator to verify the certificate chain. |
| Missing notes | Sync the notebook, check its exact title and select the correct one-based page number. |

To disconnect, remove the stored credential on the pairing page and revoke the device in your reMarkable account. Uninstalling the plugin alone does not remove its database record. No particular ChatGPT model, quota or billing behavior is guaranteed.
