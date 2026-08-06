# Chrome Web Store Listing Draft

Use this content when filling the Chrome Developer Dashboard for the first public English listing.

## Product Details

Name: ChatGPT Conversation Exporter

Short description: Export ChatGPT conversations locally as PDF, Markdown, text, JSON, CSV, or PNG.

Recommended category: Productivity

Language: English

Detailed description:

ChatGPT Conversation Exporter helps you save selected ChatGPT messages as clean local files.

Use it when you want to archive a conversation, save research notes, hand off useful answers, or keep a copy of selected prompts and responses outside the browser.

Features:

- Export selected messages instead of the whole page.
- Save as PDF, Markdown, plain text, JSON, CSV, or PNG.
- Select all messages, questions only, answers only, or a custom set.
- Preserve readable conversation structure for notes and archives.
- Process exports locally in your browser.
- Works on chatgpt.com and chat.openai.com.

The extension is designed for one purpose: exporting ChatGPT conversations that you choose. It does not send conversation content to external servers and does not use conversation data for ads, analytics, profiling, training, resale, or unrelated purposes.

## Graphic Assets

Required assets prepared in this repo:

- Store icon: `icons/icon-128.png`
- Small promo tile: `store-listing/assets/small-promo-440x280.png`
- Optional marquee tile: `store-listing/assets/marquee-1400x560.png`

Screenshots still need to be captured from the real extension UI after loading `dist` in Chrome:

- `1280x800` screenshot of the exporter button inside ChatGPT.
- `1280x800` screenshot of message selection controls.
- `1280x800` screenshot of the export format menu.
- `1280x800` screenshot of the PDF settings modal.
- `1280x800` screenshot of a completed export success state.

## Links

Homepage URL: `https://gitlab.com/j.avdeev/chatgpt-exporter`

Support URL: `https://gitlab.com/j.avdeev/chatgpt-exporter/-/issues`

Privacy policy URL:

`https://j-avdeev.gitlab.io/chatgpt-exporter/privacy/`

Before resubmitting, open this exact URL in a private/incognito browser session and confirm it returns the page titled "Privacy Policy for ChatGPT Conversation Exporter" without requiring a GitLab login. Do not submit the GitLab project homepage, repository page, or GitLab Pages root page as the privacy policy URL.

## Privacy Practices

Single purpose:

Export selected ChatGPT conversation messages into local files chosen by the user.

Permission justifications:

- `downloads`: Used only after a user starts an export, so Chrome can show a save dialog and download the generated local file.
- `https://chatgpt.com/*`: Required to read visible ChatGPT conversation content and inject the export UI on ChatGPT pages.
- `https://chat.openai.com/*`: Required for the same export UI and conversation reading behavior on the previous ChatGPT domain.

Remote code declaration:

No. The extension does not load or execute remotely hosted code. All extension code is packaged in the submitted ZIP.

Data usage disclosure:

- The extension reads website content from ChatGPT pages only to generate exports requested by the user.
- The extension does not transmit conversation content to external servers.
- The extension does not sell, share, rent, or transfer user data.
- The extension does not use user data for advertising, analytics, profiling, credit checks, lending, or unrelated purposes.
- The extension does not store conversation content in extension storage.

If the dashboard asks for collected data categories, disclose website content because the extension reads visible ChatGPT page content to create export files. Keep the explanation aligned with `PRIVACY.md`.

## Distribution

Visibility: Public

Regions: All regions

Pricing: Free

Mature content: No

Payment note: The extension includes optional support/contact links after export. Export functionality is free and does not require payment.

## Reviewer Test Instructions

No special credentials are bundled with the extension. Reviewers need access to a ChatGPT conversation in their own browser session.

Suggested review steps:

1. Load the extension and open a conversation on `https://chatgpt.com/`.
2. Confirm the exporter UI appears on the ChatGPT conversation page.
3. Select one or more messages.
4. Export Markdown, JSON, or CSV and confirm Chrome prompts for a local download.
5. Export PDF and confirm the browser print/save flow opens.
6. Confirm generated files contain only the selected messages.

Expected behavior: all exports are generated locally in the browser. Conversation content is not sent to any external server.
