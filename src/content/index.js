import { UIInjector } from './uiInjector';
import { Modal } from '../components/Modal';
import { DOMParser } from './domParser';
import { PDFGenerator } from '../utils/pdfGenerator';
import { SelectionManager } from './selectionManager';

const parser = new DOMParser();
const selectionManager = new SelectionManager(parser);
selectionManager.init();

const SUPPORT_LINKS = {
    coffee: 'https://buymeacoffee.com/j.avdeev',
    feedbackPositive: 'https://gitlab.com/j.avdeev/chatgpt-exporter',
    feedbackNegative: 'https://gitlab.com/j.avdeev/chatgpt-exporter/-/issues',
    linkedin: 'https://www.linkedin.com/in/evgenii-avdeev/',
    email: 'mailto:j.avdeev@gmail.com',
    gitlab: 'https://gitlab.com/j.avdeev/chatgpt-exporter',
};

const getConversationTitle = () => {
    return (document.title || 'ChatGPT Conversation').replace(/\s*[-|]\s*ChatGPT\s*$/i, '').trim() || 'ChatGPT Conversation';
};

const sanitizeFileName = (value) => {
    return (value || 'chatgpt-export')
        .replace(/[<>:"/\\|?*\x00-\x1f]/g, '-')
        .replace(/\s+/g, ' ')
        .trim()
        .replace(/^\.+|\.+$/g, '')
        .slice(0, 120) || 'chatgpt-export';
};

const normalizeText = (value) => {
    const text = String(value ?? '').replace(/\r\n?/g, '\n').replace(/\u00a0/g, ' ');

    // Leave fenced code untouched so indentation survives; tidy prose only.
    return text
        .split(/((?:^|(?<=\n))```[^\n]*\n[\s\S]*?\n```(?=\n|$))/)
        .map((part, index) => index % 2 === 1 ? part : part
            .replace(/[ \t]+\n/g, '\n')
            .replace(/\n[ \t]+/g, '\n')
            .replace(/\n{3,}/g, '\n\n'))
        .join('')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
};

const blockToText = (element) => {
    if (!element) return '';

    const tagName = element.tagName?.toLowerCase();
    if (tagName === 'pre') {
        const language = (element.dataset?.language || '').replace(/[^\w+#.-]/g, '');
        return `\n\`\`\`${language}\n${element.textContent.replace(/\n+$/g, '')}\n\`\`\`\n`;
    }

    if (tagName === 'br') {
        return '\n';
    }

    if (tagName === 'table') {
        return `\n${tableToText(element)}\n`;
    }

    const headingLevel = /^h([1-6])$/.exec(tagName)?.[1];
    if (headingLevel) {
        return `\n${'#'.repeat(Number(headingLevel))} ${normalizeText(element.textContent).replace(/\s+/g, ' ')}\n`;
    }

    if (tagName === 'li') {
        return `- ${normalizeText(Array.from(element.childNodes).map(nodeToText).join(''))}\n`;
    }

    const text = Array.from(element.childNodes).map(nodeToText).join('');
    if (['p', 'div', 'section', 'article', 'blockquote', 'ul', 'ol', 'table', 'tr', 'h1', 'h2', 'h3', 'h4'].includes(tagName)) {
        return `\n${text.trim()}\n`;
    }

    return text;
};

const tableToText = (table) => {
    const rows = Array.from(table.querySelectorAll('tr')).map(row => {
        return Array.from(row.querySelectorAll('th, td')).map(cell => {
            return normalizeText(cell.textContent).replace(/\s+/g, ' ').replace(/\|/g, '\\|');
        });
    }).filter(cells => cells.length > 0);
    if (rows.length === 0) return '';

    const width = Math.max(...rows.map(cells => cells.length));
    const line = cells => `| ${Array.from({ length: width }, (_, i) => cells[i] ?? '').join(' | ')} |`;
    return [line(rows[0]), line(Array(width).fill('---')), ...rows.slice(1).map(line)].join('\n');
};

const nodeToText = (node) => {
    if (node.nodeType === Node.TEXT_NODE) {
        return node.textContent;
    }

    if (node.nodeType !== Node.ELEMENT_NODE) {
        return '';
    }

    return blockToText(node);
};

const getMessageText = (message) => {
    return normalizeText(blockToText(message.element));
};

const getSelectedMessagesOrAlert = () => {
    const messages = selectionManager.getSelectedMessages();
    if (!messages || messages.length === 0) {
        alert('No messages selected! Please select at least one message.');
        return [];
    }
    return messages;
};

const blobToDataUrl = (blob) => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(blob);
    });
};

const openSupportLink = (url) => {
    if (!url || url === '#') return;
    window.open(url, '_blank', 'noopener,noreferrer');
};

const showExportSuccessModal = (format) => {
    document.getElementById('cpe-success-overlay')?.remove();

    const overlay = document.createElement('div');
    overlay.id = 'cpe-success-overlay';
    overlay.className = 'cpe-success-overlay';
    overlay.innerHTML = `
      <div class="cpe-success-modal" role="dialog" aria-modal="true" aria-labelledby="cpe-success-title">
        <button class="cpe-success-close" type="button" aria-label="Close">&times;</button>
        <h2 id="cpe-success-title">Export Success!</h2>
        <p class="cpe-success-note">Your ${format} export is ready. Thanks for using the extension.</p>
        <div class="cpe-success-feedback" aria-label="Feedback">
          <span>Leave your feedback</span>
          <button type="button" data-link="feedbackPositive" title="Leave positive feedback">Good</button>
          <button type="button" data-link="feedbackNegative" title="Leave feedback">Issue</button>
        </div>
        <button class="cpe-coffee-btn" type="button" data-link="coffee">
          <span class="cpe-coffee-icon" aria-hidden="true"></span>
          <span>Buy me a coffee</span>
        </button>
        <p class="cpe-success-contact">
          If you have any issues or ideas, feel free to reach out.
        </p>
        <div class="cpe-social-links">
          <button type="button" data-link="linkedin" title="LinkedIn">in</button>
          <button type="button" data-link="email" title="Email">@</button>
          <button type="button" data-link="gitlab" title="GitLab">GL</button>
        </div>
      </div>
    `;

    overlay.querySelector('.cpe-success-close').addEventListener('click', () => overlay.remove());
    overlay.addEventListener('click', event => {
        if (event.target === overlay) overlay.remove();
    });

    overlay.querySelectorAll('[data-link]').forEach(button => {
        button.addEventListener('click', () => openSupportLink(SUPPORT_LINKS[button.dataset.link]));
    });

    document.body.appendChild(overlay);
    requestAnimationFrame(() => overlay.classList.add('open'));
};

const downloadBlobWithSaveDialog = async (fileName, blob, format) => {
    const url = await blobToDataUrl(blob);
    const response = await chrome.runtime.sendMessage({
        type: 'cpe-download',
        fileName,
        url,
    });

    if (!response?.ok) {
        throw new Error(response?.error || 'Download failed');
    }

    showExportSuccessModal(format);
};

const downloadTextFile = async (fileName, content, mimeType, format) => {
    const blob = new Blob([content], { type: mimeType });
    await downloadBlobWithSaveDialog(fileName, blob, format);
};

const quoteCsv = (value) => {
    return `"${String(value ?? '').replace(/"/g, '""')}"`;
};

const buildTextExport = (messages) => {
    return messages.map((message, index) => {
        const role = message.role === 'user' ? 'Question' : message.role === 'assistant' ? 'Answer' : 'Message';
        return `${role} ${index + 1}\n${getMessageText(message)}`;
    }).join('\n\n---\n\n');
};

const buildMarkdownExport = (messages) => {
    return messages.map((message, index) => {
        const role = message.role === 'user' ? 'Question' : message.role === 'assistant' ? 'Answer' : 'Message';
        return `## ${role} ${index + 1}\n\n${getMessageText(message)}`;
    }).join('\n\n');
};

const buildCsvExport = (messages) => {
    const rows = [['index', 'role', 'timestamp', 'text'].map(quoteCsv).join(',')];
    messages.forEach((message, index) => {
        rows.push([
            index + 1,
            message.role,
            message.timestampSource === 'dom' ? message.timestamp : '',
            getMessageText(message),
        ].map(quoteCsv).join(','));
    });
    return rows.join('\n');
};

const buildJsonExport = (messages) => {
    return JSON.stringify({
        title: getConversationTitle(),
        exportedAt: new Date().toISOString(),
        messages: messages.map((message, index) => ({
            index: index + 1,
            role: message.role,
            timestamp: message.timestampSource === 'dom' ? message.timestamp : null,
            timestampSource: message.timestampSource || null,
            text: getMessageText(message),
        })),
    }, null, 2);
};

const wrapCanvasLine = (context, text, x, y, maxWidth, lineHeight) => {
    if (!text) return y + lineHeight;

    const words = text.split(/([ \t]+)/).filter(Boolean);
    let line = '';
    let currentY = y;

    words.forEach(part => {
        const testLine = line + part;
        if (context.measureText(testLine).width > maxWidth && line.trim()) {
            context.fillText(line, x, currentY);
            line = part.trimStart();
            currentY += lineHeight;
        } else {
            line = testLine;
        }
    });

    if (line) {
        context.fillText(line, x, currentY);
        currentY += lineHeight;
    }

    return currentY;
};

const drawCanvasText = (context, text, x, y, maxWidth, lineHeight) => {
    const lines = normalizeText(text).split('\n');
    const proseFont = context.font;
    const codeFont = proseFont.replace(/(\d+px)\s.*$/, '$1 Consolas, "Liberation Mono", Menlo, monospace');
    let inCode = false;
    let currentY = y;

    lines.forEach(line => {
        if (/^```/.test(line)) {
            inCode = !inCode;
            context.font = inCode ? codeFont : proseFont;
            return;
        }

        if (inCode) {
            // Keep indentation: canvas collapses nothing, so draw the line as-is.
            currentY = wrapCanvasLine(context, line.replace(/\t/g, '    '), x, currentY, maxWidth, lineHeight);
            return;
        }

        if (!line.trim()) {
            currentY += Math.round(lineHeight * 0.7);
            return;
        }

        currentY = wrapCanvasLine(context, line, x, currentY, maxWidth, lineHeight);
    });

    context.font = proseFont;
    return currentY;
};

const exportPng = async (messages) => {
    const width = 1200;
    const padding = 48;
    const maxTextWidth = width - padding * 2;
    const lineHeight = 28;
    const blocks = messages.map((message, index) => {
        const role = message.role === 'user' ? 'Question' : message.role === 'assistant' ? 'Answer' : 'Message';
        return {
            title: `${role} ${index + 1}`,
            text: getMessageText(message),
        };
    });

    const measureCanvas = document.createElement('canvas');
    const measureContext = measureCanvas.getContext('2d');
    measureContext.font = '24px system-ui, sans-serif';
    let height = padding + 56;
    blocks.forEach(block => {
        height += 40;
        height = drawCanvasText(measureContext, block.text, padding, height, maxTextWidth, lineHeight) + 28;
    });
    height += padding;

    const canvas = document.createElement('canvas');
    canvas.width = width;
    // Chrome caps canvas height at 32767px; longer exports are cut off there.
    canvas.height = Math.min(Math.max(height, 600), 32000);
    const context = canvas.getContext('2d');
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = '#111827';
    context.font = '700 34px system-ui, sans-serif';
    context.fillText(getConversationTitle(), padding, padding + 10);

    let y = padding + 64;
    blocks.forEach(block => {
        context.fillStyle = '#10a37f';
        context.font = '700 22px system-ui, sans-serif';
        context.fillText(block.title, padding, y);
        y += 34;
        context.fillStyle = '#111827';
        context.font = '24px system-ui, sans-serif';
        y = drawCanvasText(context, block.text, padding, y, maxTextWidth, lineHeight) + 24;
    });

    const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
    if (!blob) throw new Error('PNG generation failed');
    await downloadBlobWithSaveDialog(`${sanitizeFileName(getConversationTitle())}.png`, blob, 'PNG');
};

const exportSelectedMessages = async (format) => {
    const messages = getSelectedMessagesOrAlert();
    if (messages.length === 0) return;

    const baseName = sanitizeFileName(getConversationTitle());
    const normalizedFormat = (format || 'PDF').toUpperCase();

    if (normalizedFormat === 'PDF') {
        modal.open();
        return;
    }

    if (normalizedFormat === 'PNG') {
        try {
            await exportPng(messages);
        } catch (error) {
            console.error('CPE: PNG export failed', error);
            alert(`PNG export failed: ${error.message}`);
        }
        return;
    }

    const builders = {
        CSV: () => ({ ext: 'csv', mime: 'text/csv;charset=utf-8', content: buildCsvExport(messages) }),
        JSON: () => ({ ext: 'json', mime: 'application/json;charset=utf-8', content: buildJsonExport(messages) }),
        TEXT: () => ({ ext: 'txt', mime: 'text/plain;charset=utf-8', content: buildTextExport(messages) }),
        MARKDOWN: () => ({ ext: 'md', mime: 'text/markdown;charset=utf-8', content: buildMarkdownExport(messages) }),
    };

    const output = builders[normalizedFormat]?.();
    if (!output) {
        alert(`Unsupported export format: ${normalizedFormat}`);
        return;
    }

    try {
        await downloadTextFile(`${baseName}.${output.ext}`, output.content, output.mime, normalizedFormat);
    } catch (error) {
        console.error('CPE: Export download failed', error);
        alert(`Export failed: ${error.message}`);
    }
};

const handleExportConfirm = async (settings) => {
    const messages = getSelectedMessagesOrAlert();
    if (messages.length === 0) return;

    try {
        const generator = new PDFGenerator(settings);
        const blob = await generator.generate(messages);
        await downloadBlobWithSaveDialog(`${settings.fileName}.pdf`, blob, 'PDF');
    } catch (error) {
        console.error('CPE: PDF export failed', error);
        alert(`PDF export failed: ${error.message}`);
    }
};

const modal = new Modal(handleExportConfirm);

const handleExportClick = (format = 'PDF') => {
    exportSelectedMessages(format);
};

const injector = new UIInjector(handleExportClick, selectionManager);
injector.observe();
