import { UIInjector } from './uiInjector';
import { Modal } from '../components/Modal';
import { DOMParser } from './domParser';
import { PDFGenerator } from '../utils/pdfGenerator';

console.log('ChatGPT PDF Exporter: Content script initialized');

const parser = new DOMParser();

const handleExportConfirm = async (settings) => {
    console.log('Starting export with settings:', settings);
    const messages = parser.getMessages(settings);

    if (!messages || messages.length === 0) {
        alert('No messages found to export.');
        return;
    }

    const generator = new PDFGenerator(settings);
    await generator.generate(messages);
};

const modal = new Modal(handleExportConfirm);

const handleExportClick = () => {
    modal.open();
};

const injector = new UIInjector(handleExportClick);
injector.observe();
