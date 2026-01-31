import './styles.css';

export class UIInjector {
    constructor(onExportClick) {
        this.onExportClick = onExportClick;
        this.buttonId = 'cpe-export-btn';
    }

    injectButton() {
        if (document.getElementById(this.buttonId)) return;

        console.log('CPE: Injecting Export Button...');
        const btn = document.createElement('button');
        btn.id = this.buttonId;
        btn.className = 'cpe-floating-btn';
        btn.title = 'Export conversation to PDF';

        // Safety: Inline styles in case CSS fails to load
        Object.assign(btn.style, {
            position: 'fixed',
            bottom: '20px',
            right: '20px',
            width: '50px',
            height: '50px',
            borderRadius: '50%',
            backgroundColor: '#10a37f',
            color: 'white',
            border: 'none',
            cursor: 'pointer',
            zIndex: '2147483647', // Max z-index
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 4px 12px rgba(0,0,0,0.15)'
        });

        // Icon (Simple download icon)
        btn.innerHTML = `
      <svg viewBox="0 0 24 24" style="width: 24px; height: 24px; fill: currentColor;">
        <path d="M5 20h14v-2H5v2zM19 9h-4V3H9v6H5l7 7 7-7z"/>
      </svg>
    `;

        btn.addEventListener('click', () => {
            console.log('CPE: Export button clicked');
            this.onExportClick();
        });

        try {
            document.body.appendChild(btn);
            console.log('CPE: Button appended to body');
        } catch (e) {
            console.error('CPE: Failed to append button', e);
        }
    }

    // Monitor SPA changes or DOM wipes
    observe() {
        console.log('CPE: Starting observer');
        this.injectButton();

        const observer = new MutationObserver((mutations) => {
            if (!document.getElementById(this.buttonId)) {
                console.log('CPE: Button lost, re-injecting...');
                this.injectButton();
            }
        });

        observer.observe(document.body, { childList: true, subtree: true });

        // Backup interval
        setInterval(() => {
            if (!document.getElementById(this.buttonId)) {
                this.injectButton();
            }
        }, 3000);
    }
}
