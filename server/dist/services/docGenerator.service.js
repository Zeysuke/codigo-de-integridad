"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.docGeneratorService = exports.DocGeneratorService = void 0;
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const child_process_1 = require("child_process");
const util_1 = require("util");
const pizzip_1 = __importDefault(require("pizzip"));
const docxtemplater_1 = __importDefault(require("docxtemplater"));
const execAsync = (0, util_1.promisify)(child_process_1.exec);
class DocGeneratorService {
    templatesDir = path_1.default.resolve(__dirname, '../../templates');
    uploadsDir = path_1.default.resolve(__dirname, '../../uploads');
    async generateDocument(templateName, outputFolder, outputBaseName, data) {
        const templatePath = path_1.default.join(this.templatesDir, `${templateName}.docx`);
        if (!fs_1.default.existsSync(templatePath)) {
            throw new Error(`La plantilla oficial no existe en: ${templatePath}`);
        }
        const content = fs_1.default.readFileSync(templatePath, 'binary');
        const zip = new pizzip_1.default(content);
        const doc = new docxtemplater_1.default(zip, {
            paragraphLoop: true,
            linebreaks: true,
            nullGetter: () => '',
        });
        doc.render(data);
        const buffer = doc.getZip().generate({
            type: 'nodebuffer',
            compression: 'DEFLATE',
        });
        const targetDir = path_1.default.join(this.uploadsDir, outputFolder);
        if (!fs_1.default.existsSync(targetDir)) {
            fs_1.default.mkdirSync(targetDir, { recursive: true });
        }
        const docxFilename = `${outputBaseName}.docx`;
        const pdfFilename = `${outputBaseName}.pdf`;
        const docxPath = path_1.default.join(targetDir, docxFilename);
        const pdfPath = path_1.default.join(targetDir, pdfFilename);
        fs_1.default.writeFileSync(docxPath, buffer);
        await this.convertDocxToPdf(docxPath, targetDir);
        return {
            docxPath,
            pdfPath,
            docxUrl: `/uploads/${outputFolder}/${docxFilename}`,
            pdfUrl: `/uploads/${outputFolder}/${pdfFilename}`,
        };
    }
    async convertDocxToPdf(docxPath, outputDir) {
        try {
            const command = `soffice --headless --convert-to pdf "${docxPath}" --outdir "${outputDir}"`;
            await execAsync(command);
        }
        catch {
            console.warn('LibreOffice no detectado en el PATH; se conservó el archivo .docx generado.');
        }
    }
}
exports.DocGeneratorService = DocGeneratorService;
exports.docGeneratorService = new DocGeneratorService();
