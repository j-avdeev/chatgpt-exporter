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
        let liveNodes = document.querySelectorAll('[data-message-author-role]');
        if (liveNodes.length === 0) liveNodes = document.querySelectorAll('article');

        liveNodes.forEach(node => {
            if (!node.querySelector(`.${this.className}`)) {
                this.injectCheckbox(node);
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

        const wrapper = document.createElement('div');
        wrapper.className = this.className;

        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.className = 'cpe-checkbox';

        const role = node.getAttribute('data-message-author-role');
        const isAssistant = role === 'assistant';
        checkbox.checked = isAssistant;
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
            const role = node.getAttribute('data-message-author-role');
            const cb = node.querySelector('.cpe-checkbox');
            if (cb) cb.checked = (role === 'user');
        });
        this.notifyChange();
    }

    selectAnswers() {
        const nodes = this.getLiveNodes();
        nodes.forEach(node => {
            const role = node.getAttribute('data-message-author-role');
            const cb = node.querySelector('.cpe-checkbox');
            if (cb) cb.checked = (role === 'assistant');
        });
        this.notifyChange();
    }

    selectNone() {
        this.setAll(false);
    }

    getLiveNodes() {
        let nodes = document.querySelectorAll('[data-message-author-role]');
        if (nodes.length === 0) nodes = document.querySelectorAll('article');
        return nodes;
    }

    getMessagePreview(node) {
        const parsed = this.parser.parseMessage(node);
        return (parsed.element.textContent || '').replace(/\s+/g, ' ').trim();
    }

    getMessageSummaries() {
        return Array.from(this.getLiveNodes()).map((node, index) => {
            const role = node.getAttribute('data-message-author-role') || 'unknown';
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
        const node = Array.from(this.getLiveNodes())[index];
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
