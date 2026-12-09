import './styles.css';

export class UIInjector {
    constructor(onExportClick, selectionManager) {
        this.onExportClick = onExportClick;
        this.selectionManager = selectionManager;
        this.buttonId = 'cpe-export-btn';
        this.panelBtnId = 'cpe-panel-btn';
        this.panelId = 'cpe-selection-panel';
        this.format = 'PDF';
        this.isExpanded = false;
        this.isPanelOpen = false;
    }

    injectButton() {
        if (!document.getElementById(this.buttonId)) {
            const btn = document.createElement('button');
            btn.id = this.buttonId;
            btn.className = 'cpe-floating-btn';
            btn.title = 'Export selected messages';
            btn.innerHTML = `
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M5 20h14v-2H5v2zM19 9h-4V3H9v6H5l7 7 7-7z"/>
          </svg>
        `;
            btn.addEventListener('click', () => {
                if (this.format === 'PDF') this.closePanel();
                this.onExportClick(this.format);
            });
            document.body.appendChild(btn);
        }

        if (this.selectionManager && !document.getElementById(this.panelBtnId)) {
            const panelBtn = document.createElement('button');
            panelBtn.id = this.panelBtnId;
            panelBtn.className = 'cpe-secondary-btn';
            panelBtn.title = 'Select messages';
            panelBtn.innerHTML = `
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M3 6h18v2H3V6zm0 5h18v2H3v-2zm0 5h18v2H3v-2z"/>
          </svg>
        `;
            panelBtn.addEventListener('click', () => this.togglePanel());
            document.body.appendChild(panelBtn);
        }

        if (this.selectionManager && !document.getElementById(this.panelId)) {
            this.injectPanel();
        }
    }

    injectPanel() {
        const panel = document.createElement('aside');
        panel.id = this.panelId;
        panel.className = 'cpe-selection-panel';
        panel.innerHTML = this.getPanelTemplate();
        document.body.appendChild(panel);

        panel.querySelector('[data-action="close"]').addEventListener('click', () => this.closePanel());
        panel.querySelector('[data-action="all"]').addEventListener('click', () => this.selectionManager.setAll(true));
        panel.querySelector('[data-action="questions"]').addEventListener('click', () => this.selectionManager.selectQuestions());
        panel.querySelector('[data-action="answers"]').addEventListener('click', () => this.selectionManager.selectAnswers());
        panel.querySelector('[data-action="none"]').addEventListener('click', () => this.selectionManager.selectNone());
        panel.querySelector('[data-action="expand"]').addEventListener('click', () => {
            this.isExpanded = !this.isExpanded;
            this.renderPanelMessages();
        });
        panel.querySelector('[data-action="export"]').addEventListener('click', () => {
            if (this.format === 'PDF') this.closePanel();
            this.onExportClick(this.format);
        });
        panel.querySelector('#cpe-output-format').addEventListener('change', (event) => {
            this.format = event.target.value;
        });

        this.selectionManager.onChange(() => this.renderPanelMessages());
        this.renderPanelMessages();
    }

    getPanelTemplate() {
        return `
      <div class="cpe-panel-header">
        <h2>Select Messages</h2>
        <button class="cpe-panel-icon-btn" data-action="close" title="Close panel">&times;</button>
      </div>
      <div class="cpe-panel-hint">Choose messages and output format before export.</div>
      <div class="cpe-panel-filters">
        <button type="button" data-action="all">All</button>
        <button type="button" data-action="questions">Questions</button>
        <button type="button" data-action="answers">Answers</button>
        <button type="button" data-action="none">None</button>
      </div>
      <div class="cpe-panel-list" id="cpe-panel-list"></div>
      <div class="cpe-panel-footer">
        <div class="cpe-panel-count" id="cpe-panel-count">0/0</div>
        <button class="cpe-panel-link-btn" type="button" data-action="expand">Expand</button>
        <select class="cpe-panel-format" id="cpe-output-format" title="Output format">
          <option value="CSV">CSV</option>
          <option value="JSON">JSON</option>
          <option value="TEXT">TEXT</option>
          <option value="MARKDOWN">MARKDOWN</option>
          <option value="PDF" selected>PDF</option>
          <option value="PNG">PNG</option>
        </select>
        <button class="cpe-panel-export-btn" type="button" data-action="export">Export</button>
      </div>
    `;
    }

    getRoleIcon(role) {
        if (role === 'assistant') return 'AI';
        if (role === 'user') return 'U';
        return '?';
    }

    renderPanelMessages() {
        const panel = document.getElementById(this.panelId);
        if (!panel) return;

        const list = panel.querySelector('#cpe-panel-list');
        const count = panel.querySelector('#cpe-panel-count');
        const expandBtn = panel.querySelector('[data-action="expand"]');
        const summaries = this.selectionManager.getMessageSummaries();
        const selectedCount = summaries.filter(item => item.checked).length;

        // ChatGPT mutates the page constantly. Rebuilding an unchanged list would
        // replace the row the user is clicking, so the click would be lost.
        const signature = JSON.stringify([this.isExpanded, summaries]);
        if (signature === this.lastRenderSignature) return;
        this.lastRenderSignature = signature;

        count.innerText = `${selectedCount}/${summaries.length}`;
        expandBtn.innerText = this.isExpanded ? 'Collapse' : 'Expand';
        list.innerHTML = '';

        summaries.forEach(item => {
            const row = document.createElement('label');
            row.className = `cpe-panel-message ${this.isExpanded ? 'expanded' : ''}`;

            const checkbox = document.createElement('input');
            checkbox.type = 'checkbox';
            checkbox.checked = item.checked;
            checkbox.addEventListener('change', () => {
                this.selectionManager.setMessageChecked(item.index, checkbox.checked);
            });

            const role = document.createElement('span');
            role.className = `cpe-panel-role role-${item.role}`;
            role.innerText = this.getRoleIcon(item.role);

            const preview = document.createElement('span');
            preview.className = 'cpe-panel-preview';
            preview.innerText = item.preview;

            row.appendChild(checkbox);
            row.appendChild(role);
            row.appendChild(preview);
            list.appendChild(row);
        });
    }

    scheduleRender() {
        if (this.renderScheduled) return;
        this.renderScheduled = true;
        requestAnimationFrame(() => {
            this.renderScheduled = false;
            if (this.isPanelOpen) this.renderPanelMessages();
        });
    }

    togglePanel() {
        this.isPanelOpen = !this.isPanelOpen;
        document.getElementById(this.panelId)?.classList.toggle('open', this.isPanelOpen);
        if (this.isPanelOpen) this.renderPanelMessages();
    }

    closePanel() {
        this.isPanelOpen = false;
        document.getElementById(this.panelId)?.classList.remove('open');
    }

    observe() {
        this.injectButton();
        const observer = new MutationObserver((mutations) => {
            const onlyPanelChanged = mutations.every(mutation => {
                return mutation.target instanceof Element && mutation.target.closest(`#${this.panelId}`);
            });
            if (onlyPanelChanged) return;

            if (!document.getElementById(this.buttonId) || !document.getElementById(this.panelId)) {
                this.injectButton();
            }
            this.scheduleRender();
        });

        observer.observe(document.body, { childList: true, subtree: true });

        setInterval(() => {
            if (!document.getElementById(this.buttonId) || !document.getElementById(this.panelId)) {
                this.injectButton();
            }
        }, 3000);
    }
}
