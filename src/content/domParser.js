// ChatGPT has shipped several DOM layouts. Each entry describes one of them;
// the parser uses whichever matches the current page.
//  - current (late 2026): <li data-message-role="user|assistant">, content in
//    [data-assistant-markdown] / [data-user-message-bubble]
//  - legacy: <div data-message-author-role="...">, content in .markdown
const ROLE_ATTRIBUTES = ['data-message-role', 'data-message-author-role'];
const MESSAGE_SELECTOR = ROLE_ATTRIBUTES.map(attribute => `[${attribute}]`).join(', ');

const CONTENT_SELECTORS = [
    '[data-assistant-markdown-root]',
    '[data-assistant-markdown]',
    '[data-user-message-bubble]',
    '.markdown',
    '[data-message-author-role] > div',
];

// Page chrome that lives inside a message node but is not message content.
const NOISE_SELECTORS = [
    'button',
    '.cpe-checkbox-wrapper',
    '[data-message-attribution]',
    '[data-message-actions]',
    '[data-message-content-controls]',
    '[data-message-intervention]',
    '[data-assistant-placeholder-slot]',
    '[data-conversation-ads-supplement]',
    '[data-conversation-inline-beacon-slot]',
    '[role="status"]',
    '[hidden]',
].join(', ');

export class DOMParser {
    getMessageNodes() {
        let nodes = Array.from(document.querySelectorAll(MESSAGE_SELECTOR))
            // Keep the outermost node when layouts nest role attributes.
            .filter(node => !node.parentElement?.closest(MESSAGE_SELECTOR));

        if (nodes.length === 0) {
            nodes = Array.from(document.querySelectorAll('article'));
        }

        return nodes;
    }

    getRole(node) {
        for (const attribute of ROLE_ATTRIBUTES) {
            const role = node.getAttribute(attribute) || node.querySelector(`[${attribute}]`)?.getAttribute(attribute);
            if (role) return role;
        }
        return 'unknown';
    }

    getMessages() {
        const nodes = this.getMessageNodes();
        if (nodes.length === 0) {
            console.error('CPE: No messages found! Check selectors.');
            return [];
        }
        return nodes.map(node => this.parseMessage(node));
    }

    extractTimestamp(node) {
        const timestampNode = node.querySelector('time[datetime], [datetime]');
        const datetime = timestampNode?.getAttribute('datetime');
        if (datetime && !Number.isNaN(Date.parse(datetime))) {
            return { value: new Date(datetime).toISOString(), source: 'dom' };
        }

        const candidates = [
            timestampNode?.textContent,
            node.getAttribute('data-message-created-at'),
            node.getAttribute('title'),
            ...Array.from(node.querySelectorAll('time, [title]')).flatMap(el => [
                el.getAttribute('title'),
                el.textContent,
            ]),
        ];

        for (const candidate of candidates) {
            if (!candidate || !/\d/.test(candidate)) continue;
            const parsed = Date.parse(candidate);
            if (!Number.isNaN(parsed)) {
                return { value: new Date(parsed).toISOString(), source: 'dom' };
            }
        }

        // ChatGPT does not consistently expose original message times in the DOM.
        // Do not fall back to the current export time here; that would look like
        // a real message timestamp in exported files.
        return { value: null, source: 'unavailable' };
    }

    findContentNode(node) {
        for (const selector of CONTENT_SELECTORS) {
            const match = node.querySelector(selector);
            if (match) return match;
        }
        return node;
    }

    cleanContent(content) {
        content.querySelectorAll(NOISE_SELECTORS).forEach(element => element.remove());

        // Code blocks carry a language caption ("js", "python") next to <pre>.
        // Move it onto the <pre> so exports do not show it as a stray line.
        content.querySelectorAll('pre').forEach(pre => {
            let sibling = pre.previousElementSibling;
            while (sibling && !sibling.querySelector('pre')) {
                const previous = sibling.previousElementSibling;
                const label = sibling.textContent.trim();
                if (label.length > 40) break;
                if (label && !pre.dataset.language) pre.dataset.language = label;
                sibling.remove();
                sibling = previous;
            }
        });

        return content;
    }

    parseMessage(node) {
        const role = this.getRole(node);
        const content = this.cleanContent(this.findContentNode(node).cloneNode(true));
        const timestamp = this.extractTimestamp(node);

        return {
            role,
            element: content,
            timestamp: timestamp.value,
            timestampSource: timestamp.source,
        };
    }
}
