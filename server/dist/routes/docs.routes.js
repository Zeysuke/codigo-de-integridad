"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const client_1 = require("@prisma/client");
const rbac_middleware_1 = require("../middlewares/rbac.middleware");
const docGenerator_service_1 = require("../services/docGenerator.service");
const router = (0, express_1.Router)();
const prisma = new client_1.PrismaClient();
// CatÃ¡logos y Directorio Maestro para autocompletado
router.get('/catalogs', rbac_middleware_1.authenticateToken, async (_req, res) => {
    const [templates, staff] = await Promise.all([
        prisma.templateCatalog.findMany({ where: { isActive: true } }),
        prisma.staffDirectory.findMany({ where: { isActive: true }, orderBy: { fullName: 'asc' } }),
    ]);
    return res.json({ templates, staff });
});
// Agregar funcionario al Directorio Maestro
router.post('/staff', rbac_middleware_1.authenticateToken, (0, rbac_middleware_1.checkPermission)('documentos', 'canCreate'), async (req, res) => {
    try {
        const staff = await prisma.staffDirectory.upsert({
            where: { documentId: req.body.documentId },
            update: req.body,
            create: req.body,
        });
        return res.json(staff);
    }
    catch {
        return res.status(400).json({ error: 'Error guardando funcionario en directorio.' });
    }
});
// 1. Generar Listado de Asistencia (F-CIG-04)
router.post('/attendance', rbac_middleware_1.authenticateToken, (0, rbac_middleware_1.checkPermission)('documentos', 'canCreate'), async (req, res) => {
    try {
        const { dependency, eventDate, eventTime, topic, attendees } = req.body;
        const count = await prisma.attendanceSheet.count();
        const code = `ASIST-${new Date().getFullYear()}-${String(count + 1).padStart(4, '0')}`;
        const sheet = await prisma.attendanceSheet.create({
            data: {
                code,
                dependency,
                eventDate: new Date(eventDate),
                eventTime,
                topic,
                attendees: {
                    create: attendees.map((a) => ({
                        fullName: a.fullName,
                        documentId: a.documentId,
                        entity: a.entity || 'GobernaciÃ³n del QuindÃ­o',
                        position: a.position,
                        phone: a.phone || '',
                        email: a.email || '',
                    })),
                },
            },
            include: { attendees: true },
        });
        let files = { docxUrl: '', pdfUrl: '' };
        try {
            files = await docGenerator_service_1.docGeneratorService.generateDocument('F-CIG-04_Asistencia', 'asistencias', code, {
                dependencia: dependency,
                fecha: new Date(eventDate).toLocaleDateString('es-CO'),
                hora: eventTime,
                tema: topic,
                asistentes: sheet.attendees.map((a, idx) => ({
                    no: idx + 1,
                    nombres: a.fullName,
                    cedula: a.documentId,
                    entidad: a.entity,
                    cargo: a.position,
                    telefono: a.phone || '',
                    correo: a.email || '',
                })),
            });
        }
        catch (docErr) {
            console.warn('Plantilla F-CIG-04_Asistencia.docx pendiente en server/templates:', docErr);
        }
        return res.status(201).json({ sheet, files });
    }
    catch (error) {
        console.error(error);
        return res.status(500).json({ error: 'Error generando listado de asistencia.' });
    }
});
router.get('/attendance', rbac_middleware_1.authenticateToken, async (_req, res) => {
    const list = await prisma.attendanceSheet.findMany({
        include: { _count: { select: { attendees: true } } },
        orderBy: { createdAt: 'desc' },
    });
    return res.json(list);
});
// 2. Generar Acta de ReuniÃ³n (F-CIG-03)
router.post('/minutes', rbac_middleware_1.authenticateToken, (0, rbac_middleware_1.checkPermission)('documentos', 'canCreate'), async (req, res) => {
    try {
        const year = new Date().getFullYear();
        const count = await prisma.meetingMinute.count({ where: { year } });
        const consecutiveNumber = `${String(count + 1).padStart(3, '0')}-${year}`;
        const minute = await prisma.meetingMinute.create({
            data: {
                consecutiveNumber,
                year,
                meetingDate: new Date(req.body.meetingDate),
                startTime: req.body.startTime,
                endTime: req.body.endTime,
                location: req.body.location,
                hasAttendanceList: Boolean(req.body.hasAttendanceList),
                attendanceSheetId: req.body.attendanceSheetId ? Number(req.body.attendanceSheetId) : null,
                objective: req.body.objective,
                attendeesJson: req.body.attendeesJson || [],
                agendaJson: req.body.agendaJson || [],
                thematicContent: req.body.thematicContent,
                conclusions: req.body.conclusions,
                commitmentsJson: req.body.commitmentsJson || [],
                nextMeetingInfo: req.body.nextMeetingInfo || 'Por definir',
                responsibleName: req.body.responsibleName,
                responsibleRole: req.body.responsibleRole,
                elaboratedBy: req.body.elaboratedBy || 'JosÃ© Duvan Lizarazo Cubillos',
                elaboratedRole: req.body.elaboratedRole || 'Jefe de Oficina OCIG',
                status: 'FINALIZADA',
            },
        });
        let files = { docxUrl: '', pdfUrl: '' };
        try {
            files = await docGenerator_service_1.docGeneratorService.generateDocument('F-CIG-03_Acta', 'actas', `Acta_${consecutiveNumber}`, {
                acta_no: consecutiveNumber,
                fecha: new Date(req.body.meetingDate).toLocaleDateString('es-CO'),
                hora_inicio: req.body.startTime,
                hora_fin: req.body.endTime,
                lugar: req.body.location,
                objetivo: req.body.objective,
                asistentes: req.body.attendeesJson || [],
                orden_dia: req.body.agendaJson || [],
                desarrollo: req.body.thematicContent,
                conclusiones: req.body.conclusions,
                compromisos: req.body.commitmentsJson || [],
                proxima_reunion: req.body.nextMeetingInfo || 'Por definir',
                responsable_nombre: req.body.responsibleName,
                responsable_cargo: req.body.responsibleRole,
                elaboro_nombre: minute.elaboratedBy,
                elaboro_cargo: minute.elaboratedRole,
            });
        }
        catch (docErr) {
            console.warn('Plantilla F-CIG-03_Acta.docx pendiente en server/templates:', docErr);
        }
        return res.status(201).json({ minute, files });
    }
    catch (error) {
        console.error(error);
        return res.status(500).json({ error: 'Error generando el acta.' });
    }
});
router.get('/minutes', rbac_middleware_1.authenticateToken, async (_req, res) => {
    const list = await prisma.meetingMinute.findMany({ orderBy: { createdAt: 'desc' } });
    return res.json(list);
});
// 3. Generar Circular Institucional
router.post('/circulars', rbac_middleware_1.authenticateToken, (0, rbac_middleware_1.checkPermission)('documentos', 'canCreate'), async (req, res) => {
    try {
        const year = new Date().getFullYear();
        const lastCircular = await prisma.institutionalCircular.findFirst({
            orderBy: { id: 'desc' },
        });
        const nextSeq = (lastCircular?.id || 0) + 1;
        const circularNumber = `${String(nextSeq).padStart(3, '0')}-${year}`;
        const circular = await prisma.institutionalCircular.create({
            data: {
                circularNumber,
                year,
                recipient: req.body.recipient,
                sender: 'SECRETARÍA ADMINISTRATIVA – DIRECCIÓN ADMINISTRATIVA DE TALENTO HUMANO',
                subject: req.body.subject,
                introText: req.body.introText,
                scheduleJson: req.body.scheduleJson || [],
                closingText: req.body.closingText,
                secretaryName: 'JOHAN SEBASTIÁN CAÑÓN SOSA',
                directorName: 'DIANA MILENA GIRALDO LIÉVANO',
                projectedBy: req.body.projectedBy || req.user.fullName,
                reviewedBy: req.body.reviewedBy || 'Jhonny Andrés Garzón Ocampo',
            },
        });
        let files = { docxUrl: '', pdfUrl: '' };
        try {
            files = await docGenerator_service_1.docGeneratorService.generateDocument('Circular_Institucional', 'evidencias', `Circular_${circularNumber}_${year}`, {
                circular_no: circularNumber.replace("-", " DE "),
                para: circular.recipient,
                de: circular.sender,
                asunto: circular.subject,
                introduccion: circular.introText,
                cronograma: circular.scheduleJson,
                cierre: circular.closingText,
                secretario_nombre: circular.secretaryName,
                secretario_cargo: circular.secretaryTitle,
                directora_nombre: circular.directorName,
                directora_cargo: circular.directorTitle,
                proyecto: circular.projectedBy,
                reviso: circular.reviewedBy,
            });
        }
        catch (docErr) {
            console.warn('Plantilla Circular_Institucional.docx pendiente en server/templates:', docErr);
        }
        return res.status(201).json({ circular, files });
    }
    catch (error) {
        console.error(error);
        return res.status(500).json({ error: 'Error generando circular institucional.' });
    }
});
exports.default = router;
