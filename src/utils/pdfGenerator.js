export class PDFGenerator {
    constructor(settings) {
        this.settings = settings;
    }

    async generate(nodes) {
        // 1. Create a hidden iframe
        const iframe = document.createElement('iframe');
        // We position it off-screen but valid, so browsers render it. 
        // display: none prevents printing in some browsers.
        iframe.style.position = 'fixed';
        iframe.style.right = '0';
        iframe.style.bottom = '0';
        iframe.style.width = '1px'; // Tiny but visible to DOM
        iframe.style.height = '1px';
        iframe.style.border = '0';
        iframe.style.opacity = '0.01';
        document.body.appendChild(iframe);

        // 2. Open document
        const doc = iframe.contentWindow.document;
        doc.open();

        // 3. Build HTML Structure with strict printing styles
        const bgColor = '#ffffff'; // Always white paper for print
        const textColor = '#000000'; // Always black text

        // Minimal CSS reset and styling
        doc.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>ChatGPT Export</title>
        <style>
          body {
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif;
            font-size: ${this.settings.fontSize === 'small' ? '12px' : this.settings.fontSize === 'large' ? '16px' : '14px'};
            line-height: 1.6;
            color: ${textColor};
            background: ${bgColor};
            margin: 20px;
          }
          .message-wrapper {
            margin-bottom: 24px;
            page-break-inside: avoid;
            border-bottom: 1px solid #eee;
            padding-bottom: 20px;
          }
          .role-header {
            font-weight: 700;
            text-transform: uppercase;
            font-size: 0.75rem;
            margin-bottom: 8px;
            color: #666;
            letter-spacing: 0.5px;
          }
          .role-user { color: #10a37f; }
          .role-assistant { color: #444654; }
          
          /* Code blocks cleanup */
          pre {
            background: #f6f8fa;
            border-radius: 6px;
            padding: 12px;
            overflow-x: auto;
            font-family: Consolas, monospace;
            font-size: 0.9em;
            border: 1px solid #ddd;
            white-space: pre-wrap;
            margin: 10px 0;
            color: #333;
          }
          code {
            font-family: Consolas, monospace;
            background: rgba(175, 184, 193, 0.2);
            padding: 0.2em 0.4em;
            border-radius: 6px;
            font-size: 0.9em;
            color: #333;
          }
          pre code {
            background: transparent;
            padding: 0;
          }
          
          /* Links */
          a { color: #007bff; text-decoration: none; }
          a:visited { color: #007bff; }
          
          /* Hide distractions */
          button, .btn { display: none !important; }
          img, svg { max-width: 100%; height: auto; }
          
          /* Print specific */
          @media print {
            body { margin: 0; }
            .message-wrapper { break-inside: avoid; }
          }
        </style>
      </head>
      <body>
        <h1 style="font-size: 24px; margin-bottom: 10px; border-bottom: 1px solid #333; padding-bottom: 10px;">ChatGPT Conversation</h1>
        <div style="font-size: 0.8em; color: #888; margin-bottom: 30px;">
          Exported on ${new Date().toLocaleString()}
        </div>
        <div id="content-root"></div>
      </body>
      </html>
    `);
        doc.close();

        // 4. Inject Content
        const root = doc.getElementById('content-root');

        nodes.forEach(node => {
            const wrapper = doc.createElement('div');
            wrapper.className = 'message-wrapper';

            let role = node.role || 'unknown';
            let contentEl = node.element;

            // Header
            if (this.settings.includeMeta) {
                const header = doc.createElement('div');
                header.className = `role-header role-${role}`;
                header.innerText = role;
                wrapper.appendChild(header);
            }

            // Content Processing
            const contentBox = doc.createElement('div');
            // Set innerHTML to transfer structure
            contentBox.innerHTML = contentEl.innerHTML;

            // Post-process: Remove inline styles that might hide text (white on white)
            const allEls = contentBox.querySelectorAll('*');
            allEls.forEach(el => {
                // Remove background colors and text colors
                el.style.color = '';
                el.style.background = '';
                el.style.backgroundColor = '';

                // If it's a code block, we might want to preserve some logic, but our CSS handles it pretty well.
            });

            wrapper.appendChild(contentBox);
            root.appendChild(wrapper);
        });

        // 5. Trigger Print
        setTimeout(() => {
            // Focus required for some browsers
            iframe.contentWindow.focus();
            iframe.contentWindow.print();

            // Cleanup
            // We'll leave it for a minute or so
            setTimeout(() => {
                if (document.body.contains(iframe)) {
                    document.body.removeChild(iframe);
                }
            }, 60 * 1000);
        }, 500);
    }
}
