# ChatGPT Conversation Exporter

Export ChatGPT conversations locally as PDF, Markdown, text, JSON, CSV, or PNG.

<p>
  <a href="https://buymeacoffee.com/j.avdeev">
    <img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me a Coffee" width="180">
  </a>
</p>

ChatGPT Conversation Exporter is a Chrome extension for saving selected ChatGPT messages into clean local files. It works directly in the browser, lets you choose which messages to export, and does not send conversation content to external servers.

## Features

- Export selected ChatGPT messages instead of the whole page.
- Save conversations as PDF, Markdown, plain text, JSON, CSV, or PNG.
- Select all messages, only questions, only answers, or a custom set.
- Preserve readable conversation structure for notes, archives, and handoff documents.
- Generate exports locally in the browser.
- Supports `chatgpt.com` and `chat.openai.com`.

## Usage

1. Open a conversation on ChatGPT.
2. Click the exporter button.
3. Choose messages and an output format.
4. Export the file locally.

After a successful export, the extension may show optional support and contact links, including the Buy Me a Coffee button above.

## Development

```sh
npm install
npm run build        # builds the unpacked extension into dist/
```

Load `dist/` via `chrome://extensions` → Developer mode → Load unpacked.

GitHub Actions builds every push and pull request and attaches the Chrome Web Store ZIP as a workflow artifact ([ci.yml](.github/workflows/ci.yml)). Changes to `public/` on `main` publish the privacy policy to https://j-avdeev.github.io/chatgpt-exporter/privacy/ ([pages.yml](.github/workflows/pages.yml)).

### End-to-end test

`npm run test:e2e` builds the extension, opens the live chatgpt.com as a guest in Chromium, creates a short conversation, and checks message detection, selection, and export to every format. Results, screenshots, and exported files go to `test-results/e2e/`. It needs network access and a one-time `npx playwright install chromium`. Run it after ChatGPT UI changes: they are the usual reason the exporter stops finding messages.

## Privacy

The extension processes conversation content locally in your browser and only for user-initiated exports. See [PRIVACY.md](PRIVACY.md) for the full privacy policy.

## Support

If this extension saves you time, you can support development here:

[https://buymeacoffee.com/j.avdeev](https://buymeacoffee.com/j.avdeev)
