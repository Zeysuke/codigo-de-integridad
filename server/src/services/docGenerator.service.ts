import fs from 'fs';
import path from 'path';
import { exec } from 'child_process';
import { promisify } from 'util';
import PizZip from 'pizzip';
import Docxtemplater from 'docxtemplater';

const execAsync = promisify(exec);

export type TemplateType = 'F-CIG-04_Asistencia' | 'F-CIG-03_Acta' | 'Circular_Institucional';

export class DocGeneratorService {
  private templatesDir = path.resolve(__dirname, '../../templates');
  private uploadsDir = path.resolve(__dirname, '../../uploads');

  async generateDocument(
    templateName: TemplateType,
    outputFolder: 'asistencias' | 'actas' | 'evidencias',
    outputBaseName: string,
    data: Record<string, unknown>
  ): Promise<{ docxPath: string; pdfPath: string; docxUrl: string; pdfUrl: string }> {
    const templatePath = path.join(this.templatesDir, `${templateName}.docx`);

    if (!fs.existsSync(templatePath)) {
      throw new Error(`La plantilla oficial no existe en: ${templatePath}`);
    }

    const content = fs.readFileSync(templatePath, 'binary');
    const zip = new PizZip(content);

    const doc = new Docxtemplater(zip, {
      paragraphLoop: true,
      linebreaks: true,
      nullGetter: () => '',
    });

    doc.render(data);

    const buffer = doc.getZip().generate({
      type: 'nodebuffer',
      compression: 'DEFLATE',
    });

    const targetDir = path.join(this.uploadsDir, outputFolder);
    if (!fs.existsSync(targetDir)) {
      fs.mkdirSync(targetDir, { recursive: true });
    }

    const docxFilename = `${outputBaseName}.docx`;
    const pdfFilename = `${outputBaseName}.pdf`;
    const docxPath = path.join(targetDir, docxFilename);
    const pdfPath = path.join(targetDir, pdfFilename);

    fs.writeFileSync(docxPath, buffer);
    await this.convertDocxToPdf(docxPath, targetDir);

    return {
      docxPath,
      pdfPath,
      docxUrl: `/uploads/${outputFolder}/${docxFilename}`,
      pdfUrl: `/uploads/${outputFolder}/${pdfFilename}`,
    };
  }

  private async convertDocxToPdf(docxPath: string, outputDir: string): Promise<void> {
    try {
      const command = `soffice --headless --convert-to pdf "${docxPath}" --outdir "${outputDir}"`;
      await execAsync(command);
    } catch {
      console.warn('LibreOffice no detectado en el PATH; se conservó el archivo .docx generado.');
    }
  }
}

export const docGeneratorService = new DocGeneratorService();