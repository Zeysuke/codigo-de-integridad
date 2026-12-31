import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { PrismaClient } from '@prisma/client';
import { authenticateToken, checkPermission, AuthRequest } from '../middlewares/rbac.middleware';

const router = Router();
const prisma = new PrismaClient();

// Login institucional
router.post('/login', async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;
    const user = await prisma.user.findUnique({
      where: { email },
      include: { role: { include: { permissions: true } } },
    });

    if (!user || !user.isActive) {
      return res.status(401).json({ error: 'Credenciales inválidas o usuario inactivo.' });
    }

    const validPass = await bcrypt.compare(password, user.passwordHash);
    if (!validPass) {
      return res.status(401).json({ error: 'Credenciales inválidas.' });
    }

    const secret = process.env.JWT_SECRET || 'gobernacion_quindio_integridad_2026_secret_key';
    const token = jwt.sign(
      {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        roleId: user.roleId,
        roleCode: user.role.code,
      },
      secret,
      { expiresIn: '12h' }
    );

    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: 'LOGIN',
        entity: 'User',
        entityId: String(user.id),
        ipAddress: req.ip,
      },
    });

    return res.json({
      token,
      user: {
        id: user.id,
        fullName: user.fullName,
        documentId: user.documentId,
        email: user.email,
        position: user.position,
        dependency: user.dependency,
        signatureUrl: user.signatureUrl,
        role: user.role,
      },
    });
  } catch (error) {
    console.error('Error en login:', error);
    return res.status(500).json({ error: 'Error interno en autenticación.' });
  }
});

// Obtener perfil y permisos actuales
router.get('/me', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.id },
      include: { role: { include: { permissions: true } } },
    });
    return res.json(user);
  } catch {
    return res.status(500).json({ error: 'Error obteniendo perfil.' });
  }
});

// Listar roles y matriz de permisos (Solo Administrador)
router.get('/roles', authenticateToken, checkPermission('usuarios', 'canView'), async (_req: AuthRequest, res: Response) => {
  const roles = await prisma.role.findMany({
    include: { permissions: true, _count: { select: { users: true } } },
  });
  return res.json(roles);
});

// Actualizar permisos de un rol en tiempo real
router.put('/roles/permissions/:id', authenticateToken, checkPermission('usuarios', 'canEdit'), async (req: AuthRequest, res: Response) => {
  try {
    const id = Number(req.params.id);
    const { canView, canCreate, canEdit, canApprove, canDelete, canExportZip } = req.body;
    const updated = await prisma.rolePermission.update({
      where: { id },
      data: { canView, canCreate, canEdit, canApprove, canDelete, canExportZip },
    });

    await prisma.auditLog.create({
      data: {
        userId: req.user!.id,
        action: 'UPDATE_PERMISSIONS',
        entity: 'RolePermission',
        entityId: String(id),
        details: req.body,
      },
    });

    return res.json(updated);
  } catch {
    return res.status(500).json({ error: 'Error actualizando permisos del rol.' });
  }
});

// Listar y crear usuarios del sistema
router.get('/users', authenticateToken, checkPermission('usuarios', 'canView'), async (_req: AuthRequest, res: Response) => {
  const users = await prisma.user.findMany({
    select: {
      id: true, fullName: true, documentId: true, email: true,
      position: true, dependency: true, isActive: true, role: true, createdAt: true,
    },
    orderBy: { createdAt: 'desc' },
  });
  return res.json(users);
});

router.post('/users', authenticateToken, checkPermission('usuarios', 'canCreate'), async (req: AuthRequest, res: Response) => {
  try {
    const { fullName, documentId, email, password, position, dependency, roleId } = req.body;
    const passwordHash = await bcrypt.hash(password || 'Quindio2026*', 10);
    const newUser = await prisma.user.create({
      data: { fullName, documentId, email, passwordHash, position, dependency, roleId: Number(roleId) },
      include: { role: true },
    });
    return res.status(201).json(newUser);
  } catch (error) {
    console.error(error);
    return res.status(400).json({ error: 'No se pudo crear el usuario (verifique cédula o correo duplicado).' });
  }
});

export default router;