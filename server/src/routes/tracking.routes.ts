import { Router, Request, Response } from 'express';
import multer from 'multer';
import path from 'path';
import { PrismaClient } from '@prisma/client';
import { authenticateToken, checkPermission, AuthRequest } from '../middlewares/rbac.middleware';
import { zipExporterService } from '../services/zipExporter.service';

const router = Router();
const prisma = new PrismaClient();

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, path.resolve(__dirname, '../../uploads/evidencias'));
  },
  filename: (_req, file, cb) => {
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `${uniqueSuffix}${path.extname(file.originalname)}`);
  },
});
const upload = multer({ storage });

// ================= PORTAL PÚBLICO (SIN TOKEN) =================
router.get('/public/news', async (_req: Request, res: Response) => {
  const news = await prisma.newsPost.findMany({
    where: { isPublished: true },
    orderBy: { createdAt: 'desc' },
  });
  return res.json(news);
});

router.get('/public/repository', async (_req: Request, res: Response) => {
  const docs = await prisma.repositoryDoc.findMany({
    orderBy: { createdAt: 'desc' },
  });
  return res.json(docs);
});

// ================= GESTIÓN DE NOTICIAS Y REPOSITORIO =================
router.post('/news', authenticateToken, checkPermission('noticias', 'canCreate'), upload.single('coverImage'), async (req: AuthRequest, res: Response) => {
  const post = await prisma.newsPost.create({
    data: {
      title: req.body.title,
      summary: req.body.summary,
      content: req.body.content,
      category: req.body.category || 'Jornada Institucional',
      coverImage: req.file ? `/uploads/evidencias/${req.file.filename}` : null,
      authorName: req.user!.fullName,
    },
  });
  return res.status(201).json(post);
});

router.post('/repository', authenticateToken, checkPermission('repositorio', 'canCreate'), upload.single('file'), async (req: AuthRequest, res: Response) => {
  if (!req.file) {
    return res.status(400).json({ error: 'Debe adjuntar un archivo.' });
  }
  const doc = await prisma.repositoryDoc.create({
    data: {
      title: req.body.title,
      description: req.body.description,
      category: req.body.category || 'Normativa',
      fileUrl: `/uploads/evidencias/${req.file.filename}`,
      fileType: path.extname(req.file.originalname).replace('.', '').toUpperCase(),
      uploadedBy: req.user!.fullName,
    },
  });
  return res.status(201).json(doc);
});

// ================= PLAN DE ACCIÓN Y CHECKLIST 3 PASOS =================
router.get('/programs', authenticateToken, async (req: AuthRequest, res: Response) => {
  const year = Number(req.query.year) || new Date().getFullYear();
  const programs = await prisma.strategicProgram.findMany({
    where: { year },
    include: {
      activities: {
        include: {
          responsibleRole: true,
          executions: {
            include: { minute: true, attendanceSheet: true },
            orderBy: { executionNumber: 'asc' },
          },
        },
      },
    },
  });
  return res.json(programs);
});

router.post('/programs', authenticateToken, checkPermission('plan_accion', 'canCreate'), async (req: AuthRequest, res: Response) => {
  const program = await prisma.strategicProgram.create({
    data: {
      name: req.body.name,
      year: Number(req.body.year) || new Date().getFullYear(),
      description: req.body.description,
    },
  });
  return res.status(201).json(program);
});

router.post('/activities', authenticateToken, checkPermission('plan_accion', 'canCreate'), async (req: AuthRequest, res: Response) => {
  const activity = await prisma.planActivity.create({
    data: {
      programId: Number(req.body.programId),
      name: req.body.name,
      responsibleRoleId: Number(req.body.responsibleRoleId),
      targetQuantity: Number(req.body.targetQuantity),
      weightPercentage: Number(req.body.weightPercentage),
      scheduledMonths: req.body.scheduledMonths || [],
      deadlineDate: new Date(req.body.deadlineDate),
    },
    include: { responsibleRole: true },
  });
  return res.status(201).json(activity);
});

// Registrar/Actualizar ejecución con Checklist de 3 soportes (Acta + Asistencia + Fotos/Videos)
router.post(
  '/evidences',
  authenticateToken,
  checkPermission('plan_accion', 'canCreate'),
  upload.fields([
    { name: 'minuteFile', maxCount: 1 },
    { name: 'attendanceFile', maxCount: 1 },
    { name: 'photos', maxCount: 10 },
  ]),
  async (req: AuthRequest, res: Response) => {
    try {
      const files = req.files as Record<string, Express.Multer.File[]> | undefined;
      const activityId = Number(req.body.activityId);
      const executionNumber = Number(req.body.executionNumber) || 1;
      const executionDate = new Date(req.body.executionDate);
      const executionMonth = executionDate.getMonth() + 1;

      const minuteId = req.body.minuteId ? Number(req.body.minuteId) : null;
      const minuteFileUrl = files?.minuteFile?.[0]
        ? `/uploads/evidencias/${files.minuteFile[0].filename}`
        : req.body.minuteFileUrl || null;
      const hasMinute = Boolean(minuteId || minuteFileUrl);

      const attendanceSheetId = req.body.attendanceSheetId ? Number(req.body.attendanceSheetId) : null;
      const attendanceFileUrl = files?.attendanceFile?.[0]
        ? `/uploads/evidencias/${files.attendanceFile[0].filename}`
        : req.body.attendanceFileUrl || null;
      const hasAttendance = Boolean(attendanceSheetId || attendanceFileUrl);

      const mediaItems: Array<{ type: string; url: string; caption?: string }> = [];
      if (files?.photos) {
        files.photos.forEach((p) => {
          mediaItems.push({ type: 'image', url: `/uploads/evidencias/${p.filename}`, caption: p.originalname });
        });
      }
      if (req.body.videoLinks) {
        const links = JSON.parse(req.body.videoLinks) as string[];
        links.filter(Boolean).forEach((link) => {
          mediaItems.push({ type: 'video_link', url: link, caption: 'Registro audiovisual' });
        });
      }
      const hasVisualMedia = mediaItems.length > 0;

      const isComplete = hasMinute && hasAttendance && hasVisualMedia;
      const validationStatus = isComplete ? 'PENDIENTE_REVISION' : 'INCOMPLETO';

      const evidence = await prisma.activityEvidence.create({
        data: {
          activityId,
          executionNumber,
          executionMonth,
          executionDate,
          hasMinute,
          minuteId,
          minuteFileUrl,
          hasAttendance,
          attendanceSheetId,
          attendanceFileUrl,
          hasVisualMedia,
          visualMediaJson: mediaItems,
          validationStatus,
        },
      });

      return res.status(201).json(evidence);
    } catch (error) {
      console.error('Error registrando evidencia:', error);
      return res.status(500).json({ error: 'Error guardando soporte de ejecución.' });
    }
  }
);

// Aprobar o devolver evidencia (Gestor de Integridad / Administrador)
router.patch('/evidences/:id/validate', authenticateToken, checkPermission('plan_accion', 'canApprove'), async (req: AuthRequest, res: Response) => {
  const id = Number(req.params.id);
  const { validationStatus, reviewerNotes } = req.body;
  const updated = await prisma.activityEvidence.update({
    where: { id },
    data: {
      validationStatus,
      reviewerNotes,
      validatedBy: req.user!.fullName,
      validatedAt: new Date(),
    },
  });
  return res.json(updated);
});

// ================= ANALÍTICA, ALERTAS E EXPORTADOR ZIP =================
router.get('/analytics/summary', authenticateToken, async (req: AuthRequest, res: Response) => {
  const year = Number(req.query.year) || new Date().getFullYear();
  const activities = await prisma.planActivity.findMany({
    where: { program: { year } },
    include: { program: true, responsibleRole: true, executions: true },
  });

  const now = new Date();
  const alerts = activities
    .filter((act) => {
      const approvedCount = act.executions.filter((e) => e.validationStatus === 'APROBADO').length;
      return approvedCount < act.targetQuantity;
    })
    .map((act) => {
      const daysLeft = Math.ceil((new Date(act.deadlineDate).getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
      let severity = 'VERDE';
      if (daysLeft < 0) severity = 'ROJO';
      else if (daysLeft <= 15) severity = 'AMARILLO';
      return {
        activityId: act.id,
        activityName: act.name,
        programName: act.program.name,
        responsibleRole: act.responsibleRole.name,
        deadlineDate: act.deadlineDate,
        daysLeft,
        severity,
      };
    });

  return res.json({ activities, alerts });
});

router.get('/export-zip', authenticateToken, checkPermission('informes', 'canExportZip'), async (req: AuthRequest, res: Response) => {
  try {
    await zipExporterService.streamEvidenceZip(res, {
      year: Number(req.query.year) || new Date().getFullYear(),
      programId: req.query.programId ? Number(req.query.programId) : undefined,
      responsibleRoleId: req.query.responsibleRoleId ? Number(req.query.responsibleRoleId) : undefined,
      startMonth: req.query.startMonth ? Number(req.query.startMonth) : 1,
      endMonth: req.query.endMonth ? Number(req.query.endMonth) : 12,
    });
  } catch (error) {
    console.error('Error exportando ZIP:', error);
    if (!res.headersSent) {
      res.status(500).json({ error: 'Error generando paquete ZIP de evidencias.' });
    }
  }
});

export default router;