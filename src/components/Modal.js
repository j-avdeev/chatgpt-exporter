export class Modal {
    constructor(onConfirm) {
        this.onConfirm = onConfirm;
        this.modalId = 'cpe-export-modal';
        this.overlayId = 'cpe-modal-overlay';
        this.isOpen = false;
    }

    getTemplate() {
        return `
      <div class="cpe-modal-content">
        <div class="cpe-header">
          <span>Export to PDF</span>
          <button class="cpe-close-btn" id="cpe-modal-close">×</button>
        </div>
        
        <div class="cpe-form-group">
          <label class="cpe-label">
            <input type="checkbox" id="cpe-include-meta" checked> Include Metadata (Author, Time)
          </label>
        </div>

        <div class="cpe-form-group">
          <label class="cpe-label">Theme</label>
          <select class="cpe-select" id="cpe-theme-select">
            <option value="light">Light</option>
            <option value="dark">Dark</option>
          </select>
        </div>

        <div class="cpe-form-group">
            <label class="cpe-label">Font Size</label>
            <select class="cpe-select" id="cpe-font-size">
              <option value="small">Small</option>
              <option value="medium" selected>Medium</option>
              <option value="large">Large</option>
            </select>
        </div>

        <div class="cpe-actions">
          <button class="cpe-btn cpe-btn-secondary" id="cpe-modal-cancel">Cancel</button>
          <button class="cpe-btn cpe-btn-primary" id="cpe-modal-export">Export</button>
        </div>
      </div>
    `;
    }

    open() {
        if (this.isOpen) return;

        // Create overlay if not exists
        let overlay = document.getElementById(this.overlayId);
        if (!overlay) {
            overlay = document.createElement('div');
            overlay.id = this.overlayId;
            overlay.className = 'cpe-modal-overlay';
            overlay.innerHTML = this.getTemplate();
            document.body.appendChild(overlay);

            // Bind events
            document.getElementById('cpe-modal-close').onclick = () => this.close();
            document.getElementById('cpe-modal-cancel').onclick = () => this.close();
            document.getElementById('cpe-modal-export').onclick = () => this.handleExport();

            // Close on outside click
            overlay.addEventListener('click', (e) => {
                if (e.target === overlay) this.close();
            });
        }

        // Small timeout to allow transition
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
        const settings = {
            includeMeta: document.getElementById('cpe-include-meta').checked,
            theme: document.getElementById('cpe-theme-select').value,
            fontSize: document.getElementById('cpe-font-size').value,
        };
        this.onConfirm(settings);
        this.close();
    }
}
