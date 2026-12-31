# Connect Meta Muse to reMarkable

**[Open the setup page](https://remarkable-mcp.tiledmural256.chatgpt.site/)** · [Open Meta Muse](https://muse.ai/) · [Privacy and permissions](../SECURITY.md#remote-service) · [Update a deployment](chatgpt.md#update-a-deployment)

Already connected and working? **You are done.** After the server owner publishes a new version, open a new chat so Muse reloads the tools. If it still shows the old ones, remove the connector under **Settings → Connectors** and add it again with your saved key. Creating a replacement key disconnects every app using the previous one. If you have a saved key, skip to step 3.

## Step 1. Sign in to manage your key

1. Open the [setup page](https://remarkable-mcp.tiledmural256.chatgpt.site/) in a browser.
2. Select **Sign in to manage my key →**. The page uses ChatGPT to verify your identity even if you plan to use Muse. This step does not install a ChatGPT plugin.
3. Return to the setup page after sign-in. Look for **Signed in ✓**. The pairing form appears in step 2 for new users.

## Step 2. Pair your reMarkable and choose permissions

1. Select **Get a code from reMarkable ↗**. Sign in to reMarkable in the new tab.
2. Copy the eight-character code. Return to the setup page and paste it into **One-time pairing code**.
3. To send PDFs or save revisions, check **Allow creating PDFs and saving revisions**. Leave it unchecked for read-only access.
4. Select **Pair and create key**, then **Copy personal key**. Save the key in a password manager before closing the page. It is shown only once.

| What you copied | Where it goes |
| --- | --- |
| Eight-character reMarkable code | **One-time pairing code** on the setup page |
| Personal key starting with `rm1_` | **API key** in Muse’s secure connector form |
| Muse instructions | The Muse chat. These instructions contain no credentials. |

## Step 3. Connect and test in Meta Muse

1. On the setup page, expand **Meta Muse** and select **Copy Muse instructions**. Paste the instructions into [Muse](https://muse.ai/) and send them. **Never paste either credential into chat.**
2. On the **Remarkable** card, select **Connect**. Review the access notice and select **Continue**.
3. In **Add custom connector**, paste your saved `rm1_` key into **API key**, then select **Add**. If the form was already open, start here. You do not need an Arcade account.
4. Ask Muse, “Use remarkable to check my connection and return only the document count.” A count of zero is also a successful connection. Ask for confirmation before every write.

**Troubleshooting**

- **No checkbox?** Complete step 1. If you see **Key active**, check the displayed permissions. Only use **Replace key or change permissions** if you need to change access or lost the key. Update every connected app afterward.
- **No reMarkable in the catalog?** Use the custom connector request in step 3. [Meta’s connector guide](https://www.meta.com/en-gb/help/superintelligence/1687253048996149/) explains this flow.
- **Access denied?** Check that the key starts with `rm1_`, is less than 90 days old and has not been replaced. Never share a screenshot of the key.
- **Want to disconnect?** Remove the connector in Muse under **Settings → Connectors**. To revoke access for every client, select **Disconnect** on the setup page and revoke the paired device in reMarkable.


## If the copy button is unavailable

Send this request to Muse. It contains only the public address and connection instructions.

```text
Create a private custom connector called remarkable.
Use HTTPS POST to https://remarkable-mcp.tiledmural256.chatgpt.site/remote
Content-Type: application/json
Accept: application/json, text/event-stream
Discover the tools with {"jsonrpc":"2.0","id":1,"method":"tools/list","params":{}}.
Collect the personal key only through the secure API key form.
Send it only in X-Remarkable-Key to the endpoint above.
Use tools/call with params.name and params.arguments.
Test connection_status only. Report the count without titles.
Ask for confirmation before writing anything.
```

[Back to setup options](../README.md#choose-your-app)
