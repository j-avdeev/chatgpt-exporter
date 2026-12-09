import html2pdf from 'html2pdf.js';

export class PDFGenerator {
    constructor(settings) {
        this.settings = this.withDefaults(settings);
    }

    withDefaults(settings = {}) {
        return {
            fileName: 'chatgpt-export',
            contentTitle: 'ChatGPT Conversation',
            includeMeta: true,
            pageFormat: 'A4',
            orientation: 'portrait',
            pageMargin: 'normal',
            theme: 'light',
            fontSizePercent: 100,
            fontFamily: 'default',
            includeUserName: false,
            userName: '',
            includeUserEmail: false,
            userEmail: '',
            dateMode: 'exported',
            dateFormat: 'locale',
            timeFormat: '24h',
            includeToc: true,
            pageBreakPerPrompt: true,
            includeMessageTimestamps: true,
            removeIcons: true,
            ...settings,
        };
    }

    escapeHtml(value) {
        return String(value ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    }

    getPageSize() {
        const format = this.settings.pageFormat === 'Letter' ? 'Letter' : 'A4';
        const orientation = this.settings.orientation === 'landscape' ? 'landscape' : 'portrait';
        return `${format} ${orientation}`;
    }

    getPageMargin() {
        const margins = {
            narrow: '10mm',
            normal: '16mm',
            wide: '24mm',
        };
        return margins[this.settings.pageMargin] || margins.normal;
    }

    getFontFamily() {
        const fonts = {
            default: '-apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif',
            serif: 'Georgia, "Times New Roman", serif',
            mono: 'Consolas, "Liberation Mono", Menlo, monospace',
        };
        return fonts[this.settings.fontFamily] || fonts.default;
    }

    getTheme() {
        if (this.settings.theme === 'dark') {
            return {
                bg: '#202123',
                paper: '#202123',
                text: '#ececf1',
                muted: '#b4b4bc',
                border: '#4a4b53',
                codeBg: '#2f3037',
                codeText: '#f7f7f8',
                link: '#8ab4f8',
            };
        }

        return {
            bg: '#ffffff',
            paper: '#ffffff',
            text: '#111827',
            muted: '#6b7280',
            border: '#e5e7eb',
            codeBg: '#f6f8fa',
            codeText: '#24292f',
            link: '#0969da',
        };
    }

    formatDate(value) {
        const date = value ? new Date(value) : new Date();
        if (Number.isNaN(date.getTime())) return '';

        const hour12 = this.settings.timeFormat === '12h';
        const timeOptions = { hour: '2-digit', minute: '2-digit', hour12 };

        if (this.settings.dateFormat === 'mdy') {
            return `${date.toLocaleDateString(undefined, { month: '2-digit', day: '2-digit', year: 'numeric' })} ${date.toLocaleTimeString(undefined, timeOptions)}`;
        }

        if (this.settings.dateFormat === 'dmy') {
            return `${date.toLocaleDateString(undefined, { day: '2-digit', month: '2-digit', year: 'numeric' })} ${date.toLocaleTimeString(undefined, timeOptions)}`;
        }

        if (this.settings.dateFormat === 'ymd') {
            const yyyy = date.getFullYear();
            const mm = String(date.getMonth() + 1).padStart(2, '0');
            const dd = String(date.getDate()).padStart(2, '0');
            return `${yyyy}-${mm}-${dd} ${date.toLocaleTimeString(undefined, timeOptions)}`;
        }

        return date.toLocaleString(undefined, {
            year: 'numeric',
            month: 'numeric',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            hour12,
        });
    }

    getMessageLabel(node, counters) {
        if (node.role === 'user') {
            counters.user += 1;
            return `Prompt ${counters.user}`;
        }

        if (node.role === 'assistant') {
            counters.assistant += 1;
            return `Response ${counters.assistant}`;
        }

        counters.other += 1;
        return `Message ${counters.other}`;
    }

    createExportModel(nodes) {
        const counters = { user: 0, assistant: 0, other: 0 };

        return nodes.map((node, index) => ({
            ...node,
            id: `cpe-message-${index + 1}`,
            label: this.getMessageLabel(node, counters),
        }));
    }

    cleanupContent(contentBox) {
        contentBox.querySelectorAll('button, .btn, .cpe-checkbox-wrapper, input, textarea, select').forEach(element => {
            element.remove();
        });

        if (this.settings.removeIcons) {
            contentBox.querySelectorAll('svg, [data-testid*="icon" i], [class*="icon" i]').forEach(element => {
                element.remove();
            });
        }

        contentBox.querySelectorAll('*').forEach(element => {
            element.style.color = '';
            element.style.background = '';
            element.style.backgroundColor = '';
            element.style.boxShadow = '';
        });
    }

    writeDocument(doc, messages) {
        const theme = this.getTheme();
        const fontSize = Math.round(14 * (Number(this.settings.fontSizePercent) || 100) / 100);
        const title = this.escapeHtml(this.settings.contentTitle);
        const documentTitle = this.escapeHtml(this.settings.fileName || this.settings.contentTitle || 'chatgpt-export');

        doc.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>${documentTitle}</title>
        <style>
          @page {
            size: ${this.getPageSize()};
            margin: ${this.getPageMargin()};
          }

          * {
            box-sizing: border-box;
          }

          html,
          body {
            color: ${theme.text};
            background: ${theme.bg};
          }

          body {
            font-family: ${this.getFontFamily()};
            font-size: ${fontSize}px;
            line-height: 1.6;
            margin: 0;
          }

          .export-shell {
            background: ${theme.paper};
            min-height: 100vh;
          }

          .export-title {
            border-bottom: 1px solid ${theme.border};
            margin: 0 0 10px;
            padding-bottom: 12px;
            font-size: 26px;
            line-height: 1.25;
          }

          .export-meta {
            color: ${theme.muted};
            display: flex;
            flex-wrap: wrap;
            gap: 6px 18px;
            font-size: 0.85em;
            margin-bottom: 16px;
          }

          .toc {
            border: 1px solid ${theme.border};
            margin: 0 0 18px;
            padding: 10px 12px;
          }

          .toc-title {
            font-size: 0.9em;
            font-weight: 700;
            margin-bottom: 8px;
            text-transform: uppercase;
          }

          .toc ol {
            margin: 0;
            padding-left: 20px;
          }

          .toc a {
            color: ${theme.link};
            text-decoration: none;
          }

          .message-wrapper {
            border-bottom: 1px solid ${theme.border};
            margin-bottom: 18px;
            padding-bottom: 16px;
          }

          .message-wrapper.page-break-before {
            break-before: page;
            page-break-before: always;
          }

          .role-header {
            align-items: baseline;
            display: flex;
            flex-wrap: wrap;
            gap: 8px 12px;
            margin-bottom: 8px;
          }

          .role-label {
            font-size: 0.78em;
            font-weight: 800;
            letter-spacing: 0.04em;
            text-transform: uppercase;
          }

          .role-user {
            color: #10a37f;
          }

          .role-assistant {
            color: ${this.settings.theme === 'dark' ? '#ececf1' : '#444654'};
          }

          .message-time {
            color: ${theme.muted};
            font-size: 0.82em;
          }

          .message-content {
            overflow-wrap: anywhere;
          }

          pre {
            background: ${theme.codeBg};
            border: 1px solid ${theme.border};
            border-radius: 6px;
            break-inside: avoid;
            color: ${theme.codeText};
            font-family: Consolas, "Liberation Mono", Menlo, monospace;
            font-size: 0.92em;
            margin: 10px 0;
            overflow-wrap: anywhere;
            padding: 12px;
            white-space: pre-wrap;
          }

          code {
            background: ${theme.codeBg};
            border-radius: 4px;
            color: ${theme.codeText};
            font-family: Consolas, "Liberation Mono", Menlo, monospace;
            font-size: 0.92em;
            padding: 0.15em 0.35em;
          }

          pre code {
            background: transparent;
            padding: 0;
          }

          a,
          a:visited {
            color: ${theme.link};
          }

          img {
            break-inside: avoid;
            height: auto;
            max-width: 100%;
          }

          table {
            border-collapse: collapse;
            break-inside: avoid;
            width: 100%;
          }

          th,
          td {
            border: 1px solid ${theme.border};
            padding: 6px 8px;
          }

          @media print {
            .role-header,
            pre,
            table,
            img {
              break-inside: avoid;
            }
          }
        </style>
      </head>
      <body>
        <main class="export-shell">
          <h1 class="export-title">${title}</h1>
          <div class="export-meta" id="export-meta"></div>
          <nav class="toc" id="toc" aria-label="Table of contents"></nav>
          <section id="content-root"></section>
        </main>
      </body>
      </html>
    `);
        doc.close();

        this.renderMeta(doc);
        this.renderToc(doc, messages);
    }

    renderMeta(doc) {
        const meta = doc.getElementById('export-meta');
        const dateLabel = this.settings.dateMode === 'generated' ? 'Generated' : 'Exported';
        const items = [`${dateLabel} on ${this.formatDate(new Date())}`];

        if (this.settings.includeUserName && this.settings.userName) {
            items.push(`Name: ${this.settings.userName}`);
        }

        if (this.settings.includeUserEmail && this.settings.userEmail) {
            items.push(`Email: ${this.settings.userEmail}`);
        }

        items.forEach(item => {
            const span = doc.createElement('span');
            span.innerText = item;
            meta.appendChild(span);
        });
    }

    renderToc(doc, messages) {
        const toc = doc.getElementById('toc');
        if (!this.settings.includeToc || messages.length === 0) {
            toc.remove();
            return;
        }

        const title = doc.createElement('div');
        title.className = 'toc-title';
        title.innerText = 'Table of Contents';
        toc.appendChild(title);

        const list = doc.createElement('ol');
        messages.forEach(message => {
            const item = doc.createElement('li');
            const link = doc.createElement('a');
            link.href = `#${message.id}`;
            link.innerText = message.label;
            item.appendChild(link);
            list.appendChild(item);
        });
        toc.appendChild(list);
    }

    renderMessages(doc, messages) {
        const root = doc.getElementById('content-root');

        messages.forEach((node, index) => {
            const wrapper = doc.createElement('article');
            wrapper.id = node.id;
            wrapper.className = 'message-wrapper';

            if (this.settings.pageBreakPerPrompt && index > 0 && node.role === 'user') {
                wrapper.classList.add('page-break-before');
            }

            if (this.settings.includeMeta || this.settings.includeMessageTimestamps) {
                const header = doc.createElement('header');
                header.className = 'role-header';

                if (this.settings.includeMeta) {
                    const label = doc.createElement('span');
                    label.className = `role-label role-${node.role || 'unknown'}`;
                    label.innerText = node.label;
                    header.appendChild(label);
                }

                if (this.settings.includeMessageTimestamps && node.timestamp && node.timestampSource === 'dom') {
                    const time = doc.createElement('time');
                    time.className = 'message-time';
                    time.dateTime = node.timestamp;
                    time.innerText = this.formatDate(node.timestamp);
                    header.appendChild(time);
                }

                wrapper.appendChild(header);
            }

            const contentBox = doc.createElement('div');
            contentBox.className = 'message-content';
            contentBox.innerHTML = node.element.innerHTML;
            this.cleanupContent(contentBox);

            wrapper.appendChild(contentBox);
            root.appendChild(wrapper);
        });
    }

    async generate(nodes) {
        const messages = this.createExportModel(nodes);
        const iframe = document.createElement('iframe');

        // Keep the iframe renderable; display:none prevents print rendering in some browsers.
        iframe.style.position = 'fixed';
        iframe.style.left = '-10000px';
        iframe.style.top = '0';
        iframe.style.width = '794px';
        iframe.style.height = '1000px';
        iframe.style.border = '0';
        iframe.style.opacity = '0.01';
        document.body.appendChild(iframe);

        try {
            const doc = iframe.contentWindow.document;
            doc.open();
            this.writeDocument(doc, messages);
            this.renderMessages(doc, messages);

            // html2pdf clones the source into the host page. Inline the export
            // document's styles so ChatGPT's stylesheet cannot change the PDF.
            const source = doc.querySelector('.export-shell');
            const clone = source.cloneNode(true);
            const originals = [source, ...source.querySelectorAll('*')];
            const copies = [clone, ...clone.querySelectorAll('*')];
            const properties = [
                'color', 'background-color', 'font-family', 'font-size', 'font-weight',
                'font-style', 'line-height', 'letter-spacing', 'text-transform',
                'text-decoration', 'text-align', 'white-space', 'overflow-wrap',
                'margin', 'padding', 'border', 'border-radius', 'box-sizing',
                'display', 'gap', 'flex-wrap', 'align-items', 'max-width',
                'break-before', 'break-inside', 'page-break-before',
            ];
            originals.forEach((element, index) => {
                const style = iframe.contentWindow.getComputedStyle(element);
                properties.forEach(property => {
                    copies[index].style.setProperty(property, style.getPropertyValue(property));
                });
            });

            const margins = { narrow: 10, normal: 16, wide: 24 };
            return await html2pdf().set({
                margin: margins[this.settings.pageMargin] || margins.normal,
                html2canvas: { scale: 2, useCORS: true },
                jsPDF: {
                    unit: 'mm',
                    format: this.settings.pageFormat === 'Letter' ? 'letter' : 'a4',
                    orientation: this.settings.orientation === 'landscape' ? 'landscape' : 'portrait',
                },
                pagebreak: { mode: ['css', 'legacy'] },
            }).from(clone).outputPdf('blob');
        } finally {
            iframe.remove();
        }
    }
}
