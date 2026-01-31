export class DOMParser {
    constructor() {
        this.selectors = {
            messageElement: '[data-message-author-role]',
        };
    }

    getMessages(settings) {
        console.log('CPE: Starting DOM parsing...');
        // Find all message blocks
        // Strategy 1: strict data attribute
        let nodes = document.querySelectorAll(this.selectors.messageElement);
        console.log(`CPE: Strategy 1 found ${nodes.length} nodes`);

        // Strategy 2: articles (Fallback)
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

    parseMessage(node) {
        const role = node.getAttribute('data-message-author-role') || 'unknown';

        // Attempt to drill down to content to avoid capturing the whole container
        // Common selectors in ChatGPT: .markdown (assistant), .whitspace-pre-wrap (user)
        let contentNode = node.querySelector('.markdown') || node.querySelector('[data-message-author-role] > div') || node;

        // Clone logic
        const content = contentNode.cloneNode(true);

        // Cleanups
        const buttons = content.querySelectorAll('button');
        buttons.forEach(b => b.remove());

        return {
            role,
            element: content,
            timestamp: new Date().toISOString()
        };
    }
}
