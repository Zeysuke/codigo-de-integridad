"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.zipExporterService = exports.ZipExporterService = void 0;
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const archiver = require('archiver');
const client_1 = require("@prisma/client");
const prisma = new client_1.PrismaClient();
class ZipExporterService {
    uploadsRoot = path_1.default.resolve(__dirname, '../../');
    sanitizeFolderName(name) {
        return name
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/[^a-zA-Z0-9_-]/g, '_')
            .replace(/_+/g, '_')
            .substring(0, 50);
    }
    getMonthName(month) {
        const months = [
            '01_Enero', '02_Febrero', '03_Marzo', '04_Abril',
            '05_Mayo', '06_Junio', '07_Julio', '08_Agosto',
            '09_Septiembre', '10_Octubre', '11_Noviembre', '12_Diciembre',
        ];
        return months[month - 1] || `Mes_${month}`;
    }
    async streamEvidenceZip(res, filters) {
        const evidences = await prisma.activityEvidence.findMany({
            where: {
                executionMonth: {
                    gte: filters.startMonth || 1,
                    lte: filters.endMonth || 12,
                },
                activity: {
                    program: {
                        year: filters.year,
                        ...(filters.programId ? { id: filters.programId } : {}),
                    },
                    ...(filters.responsibleRoleId ? { responsibleRoleId: filters.responsibleRoleId } : {}),
                },
            },
            include: {
                activity: {
                    include: {
                        program: true,
                        responsibleRole: true,
                    },
                },
                minute: true,
                attendanceSheet: true,
            },
            orderBy: [{ executionMonth: 'asc' }, { activityId: 'asc' }],
        });
        const zipFilename = `Evidencias_Integridad_Quindio_${filters.year}.zip`;
        res.setHeader('Content-Type', 'application/zip');
        res.setHeader('Content-Disposition', `attachment; filename="${zipFilename}"`);
        const archive = archiver('zip', { zlib: { level: 9 } });
        archive.on('error', (err) => {
            throw err;
        });
        archive.pipe(res);
        const summaryLines = [
            'PROGRAMA;MES;ACTIVIDAD;EQUIPO_RESPONSABLE;EJECUCION_N;ESTADO_VALIDACION;ACTA_F_CIG_03;ASISTENCIA_F_CIG_04;FOTOS_VIDEOS',
        ];
        for (const ev of evidences) {
            const progFolder = this.sanitizeFolderName(ev.activity.program.name);
            const monthFolder = this.getMonthName(ev.executionMonth);
            const actFolder = `Act_${ev.activity.id}_${this.sanitizeFolderName(ev.activity.name)}_Ej${ev.executionNumber}`;
            const basePath = `${progFolder}/${monthFolder}/${actFolder}`;
            if (ev.minuteFileUrl) {
                const fullMinutePath = path_1.default.join(this.uploadsRoot, ev.minuteFileUrl);
                if (fs_1.default.existsSync(fullMinutePath)) {
                    const ext = path_1.default.extname(fullMinutePath);
                    const code = ev.minute?.consecutiveNumber ? `_${ev.minute.consecutiveNumber}` : '';
                    archive.file(fullMinutePath, { name: `${basePath}/01_Acta_F-CIG-03${code}${ext}` });
                }
            }
            if (ev.attendanceFileUrl) {
                const fullAttPath = path_1.default.join(this.uploadsRoot, ev.attendanceFileUrl);
                if (fs_1.default.existsSync(fullAttPath)) {
                    const ext = path_1.default.extname(fullAttPath);
                    const code = ev.attendanceSheet?.code ? `_${ev.attendanceSheet.code}` : '';
                    archive.file(fullAttPath, { name: `${basePath}/02_Asistencia_F-CIG-04${code}${ext}` });
                }
            }
            const mediaList = ev.visualMediaJson || [];
            const videoLinks = [];
            mediaList.forEach((media, idx) => {
                if (media.type === 'image') {
                    const fullImgPath = path_1.default.join(this.uploadsRoot, media.url);
                    if (fs_1.default.existsSync(fullImgPath)) {
                        const ext = path_1.default.extname(fullImgPath);
                        archive.file(fullImgPath, {
                            name: `${basePath}/03_Registro_Visual/Foto_${String(idx + 1).padStart(2, '0')}${ext}`,
                        });
                    }
                }
                else if (media.type === 'video_link') {
                    videoLinks.push(`Video ${idx + 1}: ${media.url} (${media.caption || 'Sin descripción'})`);
                }
            });
            if (videoLinks.length > 0) {
                archive.append(videoLinks.join('\n'), {
                    name: `${basePath}/03_Registro_Visual/Enlaces_Videos.txt`,
                });
            }
            summaryLines.push(`"${ev.activity.program.name}";"${monthFolder}";"${ev.activity.name}";"${ev.activity.responsibleRole.name}";${ev.executionNumber};"${ev.validationStatus}";"${ev.hasMinute ? 'SI' : 'NO'}";"${ev.hasAttendance ? 'SI' : 'NO'}";"${ev.hasVisualMedia ? 'SI' : 'NO'}"`);
        }
        archive.append('\uFEFF' + summaryLines.join('\n'), {
            name: `00_Indice_Consolidado_Evidencias_${filters.year}.csv`,
        });
        await archive.finalize();
    }
}
exports.ZipExporterService = ZipExporterService;
exports.zipExporterService = new ZipExporterService();
