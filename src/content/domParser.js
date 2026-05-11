export class DOMParser {
    constructor() {
        this.selectors = {
            messageElement: '[data-message-author-role]',
        };
    }

    getMessages(settings) {
        console.log('CPE: Starting DOM parsing...');
        let nodes = document.querySelectorAll(this.selectors.messageElement);
        console.log(`CPE: Strategy 1 found ${nodes.length} nodes`);

        if (!nodes || nodes.length === 0) {
            nodes = document.querySelectorAll('article');
            console.log(`CPE: Strategy 2 (articles) found ${nodes.length} nodes`);
        }

        if (!nodes || nodes.length === 0) {
            console.error('CPE: No messages found! Check selectors.');
            return [];
        }

        const messages = Array.from(nodes).map(node => this.parseMessage(node));
        console.log(`CPE: Parsed ${messages.length} messages`);
        return messages;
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
            node.getAttribute('data-testid'),
            node.getAttribute('aria-label'),
            node.getAttribute('title'),
            ...Array.from(node.querySelectorAll('[aria-label], [title]')).flatMap(el => [
                el.getAttribute('aria-label'),
                el.getAttribute('title'),
            ]),
        ];

        for (const candidate of candidates) {
            if (!candidate) continue;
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

    parseMessage(node) {
        const role = node.getAttribute('data-message-author-role') || 'unknown';

        // Common ChatGPT selectors: .markdown for assistant and the first role child for user messages.
        let contentNode = node.querySelector('.markdown') || node.querySelector('[data-message-author-role] > div') || node;

        const content = contentNode.cloneNode(true);

        content.querySelectorAll('button, .cpe-checkbox-wrapper').forEach(element => element.remove());

        const timestamp = this.extractTimestamp(node);

        return {
            role,
            element: content,
            timestamp: timestamp.value,
            timestampSource: timestamp.source,
        };
    }
}
