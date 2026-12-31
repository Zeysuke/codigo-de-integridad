import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export interface AuthRequest extends Request {
  user?: {
    id: number;
    email: string;
    fullName: string;
    roleId: number;
    roleCode: string;
  };
}

export const authenticateToken = (req: AuthRequest, res: Response, next: NextFunction) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Acceso denegado. Token no proporcionado.' });
  }

  try {
    const secret = process.env.JWT_SECRET || 'gobernacion_quindio_integridad_2026_secret_key';
    const decoded = jwt.verify(token, secret) as AuthRequest['user'];
    req.user = decoded;
    next();
  } catch {
    return res.status(403).json({ error: 'Token inválido o expirado.' });
  }
};

export type PermissionAction = 'canView' | 'canCreate' | 'canEdit' | 'canApprove' | 'canDelete' | 'canExportZip';

export const checkPermission = (moduleName: string, action: PermissionAction) => {
  return async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: 'Usuario no autenticado.' });
      }

      if (req.user.roleCode === 'ADMINISTRADOR') {
        return next();
      }

      const permission = await prisma.rolePermission.findUnique({
        where: {
          roleId_module: {
            roleId: req.user.roleId,
            module: moduleName,
          },
        },
      });

      if (!permission || !permission[action]) {
        return res.status(403).json({
          error: `Tu rol (${req.user.roleCode}) no tiene permiso (${action}) en el módulo '${moduleName}'.`,
        });
      }

      next();
    } catch (error) {
      console.error('Error verificando permisos RBAC:', error);
      return res.status(500).json({ error: 'Error interno al validar permisos.' });
    }
  };
};