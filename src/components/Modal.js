export class Modal {
    constructor(onConfirm) {
        this.onConfirm = onConfirm;
        this.modalId = 'cpe-export-modal';
        this.overlayId = 'cpe-modal-overlay';
        this.isOpen = false;
    }

    getConversationTitle() {
        const title = (document.title || '').replace(/\s*[-|]\s*ChatGPT\s*$/i, '').trim();
        return title || 'ChatGPT Conversation';
    }

    sanitizeFileName(value) {
        return (value || 'chatgpt-export')
            .replace(/[<>:"/\\|?*\x00-\x1f]/g, '-')
            .replace(/\s+/g, ' ')
            .trim()
            .replace(/^\.+|\.+$/g, '')
            .slice(0, 120) || 'chatgpt-export';
    }

    escapeAttribute(value) {
        return String(value ?? '')
            .replace(/&/g, '&amp;')
            .replace(/"/g, '&quot;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;');
    }

    getTemplate() {
        const title = this.getConversationTitle();
        const fileName = this.sanitizeFileName(title);
        const titleAttribute = this.escapeAttribute(title);
        const fileNameAttribute = this.escapeAttribute(fileName);

        return `
      <div class="cpe-modal-content">
        <div class="cpe-header">
          <span>Export to PDF</span>
          <button class="cpe-close-btn" id="cpe-modal-close" aria-label="Close">&times;</button>
        </div>

        <div class="cpe-form-grid">
          <label class="cpe-label" for="cpe-file-name">File Name</label>
          <input class="cpe-input" id="cpe-file-name" type="text" value="${fileNameAttribute}">

          <label class="cpe-label" for="cpe-content-title">Content Title</label>
          <input class="cpe-input" id="cpe-content-title" type="text" value="${titleAttribute}">

          <label class="cpe-label" for="cpe-page-format">Page Format</label>
          <div class="cpe-inline-fields">
            <select class="cpe-select" id="cpe-page-format">
              <option value="A4" selected>A4</option>
              <option value="Letter">Letter</option>
            </select>
            <select class="cpe-select" id="cpe-orientation">
              <option value="portrait" selected>Portrait</option>
              <option value="landscape">Landscape</option>
            </select>
          </div>

          <label class="cpe-label" for="cpe-page-margin">Page Margin</label>
          <select class="cpe-select" id="cpe-page-margin">
            <option value="narrow">Narrow</option>
            <option value="normal" selected>Normal</option>
            <option value="wide">Wide</option>
          </select>

          <label class="cpe-label" for="cpe-theme-select">Theme</label>
          <select class="cpe-select" id="cpe-theme-select">
            <option value="light" selected>Light</option>
            <option value="dark">Dark</option>
          </select>

          <label class="cpe-label" for="cpe-font-size-percent">Font Size</label>
          <div class="cpe-percent-field">
            <input class="cpe-input" id="cpe-font-size-percent" type="number" min="75" max="150" step="5" value="100">
            <span>%</span>
          </div>

          <label class="cpe-label" for="cpe-font-family">Font</label>
          <select class="cpe-select" id="cpe-font-family">
            <option value="default" selected>Default</option>
            <option value="serif">Serif</option>
            <option value="mono">Mono</option>
          </select>

          <span class="cpe-label cpe-row-label">User Info</span>
          <div class="cpe-user-fields">
            <label class="cpe-check-label"><input type="checkbox" id="cpe-include-user-name"> Name</label>
            <input class="cpe-input" id="cpe-user-name" type="text" disabled>
            <label class="cpe-check-label"><input type="checkbox" id="cpe-include-user-email"> Email</label>
            <input class="cpe-input" id="cpe-user-email" type="email" disabled>
          </div>

          <label class="cpe-label cpe-row-label" for="cpe-date-mode">Date & Time</label>
          <div class="cpe-inline-fields cpe-date-fields">
            <select class="cpe-select" id="cpe-date-mode">
              <option value="exported" selected>Exported</option>
              <option value="generated">Generated</option>
            </select>
            <select class="cpe-select" id="cpe-date-format">
              <option value="locale" selected>Locale</option>
              <option value="mdy">Month/Day/Year</option>
              <option value="dmy">Day/Month/Year</option>
              <option value="ymd">Year-Month-Day</option>
            </select>
            <select class="cpe-select" id="cpe-time-format">
              <option value="24h" selected>24 hour</option>
              <option value="12h">12 hour</option>
            </select>
          </div>
        </div>

        <div class="cpe-option-grid">
          <label class="cpe-check-label"><input type="checkbox" id="cpe-include-meta" checked> Author labels</label>
          <label class="cpe-check-label"><input type="checkbox" id="cpe-include-toc" checked> Table of Contents</label>
          <label class="cpe-check-label"><input type="checkbox" id="cpe-page-break-per-prompt" checked> Page Break Per Prompt</label>
          <label class="cpe-check-label"><input type="checkbox" id="cpe-include-message-timestamps" checked> Message Timestamps</label>
          <label class="cpe-check-label"><input type="checkbox" id="cpe-remove-icons" checked> Remove Icons</label>
        </div>

        <div class="cpe-actions">
          <button class="cpe-btn cpe-btn-secondary" id="cpe-modal-cancel">Cancel</button>
          <button class="cpe-btn cpe-btn-primary" id="cpe-modal-export">Export</button>
        </div>
      </div>
    `;
    }

    bindUserInfoToggle(checkboxId, inputId) {
        const checkbox = document.getElementById(checkboxId);
        const input = document.getElementById(inputId);
        if (!checkbox || !input) return;

        checkbox.onchange = () => {
            input.disabled = !checkbox.checked;
            if (checkbox.checked) input.focus();
        };
    }

    open() {
        if (this.isOpen) return;

        let overlay = document.getElementById(this.overlayId);
        if (!overlay) {
            overlay = document.createElement('div');
            overlay.id = this.overlayId;
            overlay.className = 'cpe-modal-overlay';
            overlay.innerHTML = this.getTemplate();
            document.body.appendChild(overlay);

            document.getElementById('cpe-modal-close').onclick = () => this.close();
            document.getElementById('cpe-modal-cancel').onclick = () => this.close();
            document.getElementById('cpe-modal-export').onclick = () => this.handleExport();
            this.bindUserInfoToggle('cpe-include-user-name', 'cpe-user-name');
            this.bindUserInfoToggle('cpe-include-user-email', 'cpe-user-email');

            overlay.addEventListener('click', (event) => {
                if (event.target === overlay) this.close();
            });
        }

        requestAnimationFrame(() => {
            overlay.classList.add('open');
        });
        this.isOpen = true;
    }

    close() {
        const overlay = document.getElementById(this.overlayId);
        if (overlay) {
            overlay.classList.remove('open');
            setTimeout(() => {
                if (overlay && overlay.parentNode) {
                    overlay.parentNode.removeChild(overlay);
                }
            }, 200);
        }
        this.isOpen = false;
    }

    handleExport() {
        const fontSizePercent = Number.parseInt(document.getElementById('cpe-font-size-percent').value, 10);
        const fileName = this.sanitizeFileName(document.getElementById('cpe-file-name').value);
        const contentTitle = document.getElementById('cpe-content-title').value.trim() || 'ChatGPT Conversation';

        const settings = {
            fileName,
            contentTitle,
            includeMeta: document.getElementById('cpe-include-meta').checked,
            pageFormat: document.getElementById('cpe-page-format').value,
            orientation: document.getElementById('cpe-orientation').value,
            pageMargin: document.getElementById('cpe-page-margin').value,
            theme: document.getElementById('cpe-theme-select').value,
            fontSizePercent: Number.isFinite(fontSizePercent) ? Math.min(Math.max(fontSizePercent, 75), 150) : 100,
            fontFamily: document.getElementById('cpe-font-family').value,
            includeUserName: document.getElementById('cpe-include-user-name').checked,
            userName: document.getElementById('cpe-user-name').value.trim(),
            includeUserEmail: document.getElementById('cpe-include-user-email').checked,
            userEmail: document.getElementById('cpe-user-email').value.trim(),
            dateMode: document.getElementById('cpe-date-mode').value,
            dateFormat: document.getElementById('cpe-date-format').value,
            timeFormat: document.getElementById('cpe-time-format').value,
            includeToc: document.getElementById('cpe-include-toc').checked,
            pageBreakPerPrompt: document.getElementById('cpe-page-break-per-prompt').checked,
            includeMessageTimestamps: document.getElementById('cpe-include-message-timestamps').checked,
            removeIcons: document.getElementById('cpe-remove-icons').checked,
        };

        this.onConfirm(settings);
        this.close();
    }
}
