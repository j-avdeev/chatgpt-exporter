export class SelectionManager {
    constructor(domParser) {
        this.parser = domParser;
        this.className = 'cpe-checkbox-wrapper';
        this.changeListeners = new Set();
    }

    init() {
        this.runInjection();

        // Observer for new messages (e.g. streaming response)
        const observer = new MutationObserver(() => {
            this.runInjection();
        });
        observer.observe(document.body, { childList: true, subtree: true });
    }

    onChange(listener) {
        this.changeListeners.add(listener);
        return () => this.changeListeners.delete(listener);
    }

    notifyChange() {
        this.changeListeners.forEach(listener => listener());
    }

    runInjection() {
        this.getLiveNodes().forEach(node => {
            if (!node.querySelector(`.${this.className}`)) {
                this.injectCheckbox(node);
            } else if (!node.classList.contains('cpe-selectable')) {
                // The page may rewrite the node's class attribute on re-render.
                node.classList.add('cpe-selectable');
            }
        });
    }

    injectCheckbox(node) {
        // Only inject if it's not already there
        // We place it in the top corner. 
        // Need to ensure the node has 'position: relative' for absolute positioning
        if (getComputedStyle(node).position === 'static') {
            node.style.position = 'relative';
        }
        node.classList.add('cpe-selectable');

        const wrapper = document.createElement('div');
        wrapper.className = this.className;

        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.className = 'cpe-checkbox';

        checkbox.checked = this.parser.getRole(node) === 'assistant';
        checkbox.addEventListener('change', () => this.notifyChange());

        wrapper.appendChild(checkbox);
        node.appendChild(wrapper);
    }

    setAll(checked) {
        document.querySelectorAll('.cpe-checkbox').forEach(cb => cb.checked = checked);
        this.notifyChange();
    }

    selectQuestions() {
        const nodes = this.getLiveNodes();
        nodes.forEach(node => {
            const role = this.parser.getRole(node);
            const cb = node.querySelector('.cpe-checkbox');
            if (cb) cb.checked = (role === 'user');
        });
        this.notifyChange();
    }

    selectAnswers() {
        const nodes = this.getLiveNodes();
        nodes.forEach(node => {
            const role = this.parser.getRole(node);
            const cb = node.querySelector('.cpe-checkbox');
            if (cb) cb.checked = (role === 'assistant');
        });
        this.notifyChange();
    }

    selectNone() {
        this.setAll(false);
    }

    getLiveNodes() {
        return this.parser.getMessageNodes();
    }

    getMessagePreview(node) {
        const parsed = this.parser.parseMessage(node);
        // Join text nodes with spaces: block elements (cells, list items) carry
        // no whitespace between them in ChatGPT's markup.
        const walker = document.createTreeWalker(parsed.element, NodeFilter.SHOW_TEXT);
        const parts = [];
        while (walker.nextNode()) parts.push(walker.currentNode.textContent);
        return parts.join(' ').replace(/\s+/g, ' ').replace(/\s+([.,;:!?)])/g, '$1').trim();
    }

    getMessageSummaries() {
        return this.getLiveNodes().map((node, index) => {
            const role = this.parser.getRole(node);
            const checkbox = node.querySelector('.cpe-checkbox');
            const text = this.getMessagePreview(node);

            return {
                index,
                role,
                checked: Boolean(checkbox?.checked),
                preview: text || '(empty message)',
            };
        });
    }

    setMessageChecked(index, checked) {
        const node = this.getLiveNodes()[index];
        const checkbox = node?.querySelector('.cpe-checkbox');
        if (!checkbox) return;

        checkbox.checked = checked;
        this.notifyChange();
    }

    getSelectedMessages() {
        const nodes = this.getLiveNodes();
        const selected = [];

        nodes.forEach(node => {
            const cb = node.querySelector('.cpe-checkbox');
            if (cb && cb.checked) {
                selected.push(this.parser.parseMessage(node));
            }
        });

        return selected;
    }
}
