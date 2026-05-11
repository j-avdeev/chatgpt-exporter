import { UIInjector } from './uiInjector';
import { Modal } from '../components/Modal';
import { DOMParser } from './domParser';
import { PDFGenerator } from '../utils/pdfGenerator';
import { SelectionManager } from './selectionManager';

console.log('ChatGPT PDF Exporter: Content script initialized');

const parser = new DOMParser();
const selectionManager = new SelectionManager(parser);
selectionManager.init();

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
    return String(value ?? '')
        .replace(/\r\n?/g, '\n')
        .replace(/\u00a0/g, ' ')
        .replace(/[ \t]+\n/g, '\n')
        .replace(/\n[ \t]+/g, '\n')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
};

const blockToText = (element) => {
    if (!element) return '';

    const tagName = element.tagName?.toLowerCase();
    if (tagName === 'pre') {
        return `\n\`\`\`\n${element.textContent.replace(/\n+$/g, '')}\n\`\`\`\n`;
    }

    if (tagName === 'br') {
        return '\n';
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

const downloadTextFile = (fileName, content, mimeType) => {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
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
    let currentY = y;

    lines.forEach(line => {
        if (!line.trim()) {
            currentY += Math.round(lineHeight * 0.7);
            return;
        }

        currentY = wrapCanvasLine(context, line, x, currentY, maxWidth, lineHeight);
    });

    return currentY;
};

const exportPng = (messages) => {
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
    canvas.height = Math.min(Math.max(height, 600), 12000);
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

    canvas.toBlob(blob => {
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `${sanitizeFileName(getConversationTitle())}.png`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);
    }, 'image/png');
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
        exportPng(messages);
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

    downloadTextFile(`${baseName}.${output.ext}`, output.content, output.mime);
};

const handleExportConfirm = async (settings) => {
    console.log('Starting export with settings:', settings);

    const messages = getSelectedMessagesOrAlert();
    if (messages.length === 0) return;
    console.log(`Exporting ${messages.length} selected messages`);

    const generator = new PDFGenerator(settings);
    await generator.generate(messages);
};

const modal = new Modal(handleExportConfirm);

const handleExportClick = (format = 'PDF') => {
    exportSelectedMessages(format);
};

const injector = new UIInjector(handleExportClick, selectionManager);
injector.observe();
