"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const client_1 = require("@prisma/client");
const rbac_middleware_1 = require("../middlewares/rbac.middleware");
const router = (0, express_1.Router)();
const prisma = new client_1.PrismaClient();
// Login institucional
router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        const user = await prisma.user.findUnique({
            where: { email },
            include: { role: { include: { permissions: true } } },
        });
        if (!user || !user.isActive) {
            return res.status(401).json({ error: 'Credenciales inválidas o usuario inactivo.' });
        }
        const validPass = await bcryptjs_1.default.compare(password, user.passwordHash);
        if (!validPass) {
            return res.status(401).json({ error: 'Credenciales inválidas.' });
        }
        const secret = process.env.JWT_SECRET || 'gobernacion_quindio_integridad_2026_secret_key';
        const token = jsonwebtoken_1.default.sign({
            id: user.id,
            email: user.email,
            fullName: user.fullName,
            roleId: user.roleId,
            roleCode: user.role.code,
        }, secret, { expiresIn: '12h' });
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
    }
    catch (error) {
        console.error('Error en login:', error);
        return res.status(500).json({ error: 'Error interno en autenticación.' });
    }
});
// Obtener perfil y permisos actuales
router.get('/me', rbac_middleware_1.authenticateToken, async (req, res) => {
    try {
        const user = await prisma.user.findUnique({
            where: { id: req.user.id },
            include: { role: { include: { permissions: true } } },
        });
        return res.json(user);
    }
    catch {
        return res.status(500).json({ error: 'Error obteniendo perfil.' });
    }
});
// Listar roles y matriz de permisos (Solo Administrador)
router.get('/roles', rbac_middleware_1.authenticateToken, (0, rbac_middleware_1.checkPermission)('usuarios', 'canView'), async (_req, res) => {
    const roles = await prisma.role.findMany({
        include: { permissions: true, _count: { select: { users: true } } },
    });
    return res.json(roles);
});
// Actualizar permisos de un rol en tiempo real
router.put('/roles/permissions/:id', rbac_middleware_1.authenticateToken, (0, rbac_middleware_1.checkPermission)('usuarios', 'canEdit'), async (req, res) => {
    try {
        const id = Number(req.params.id);
        const { canView, canCreate, canEdit, canApprove, canDelete, canExportZip } = req.body;
        const updated = await prisma.rolePermission.update({
            where: { id },
            data: { canView, canCreate, canEdit, canApprove, canDelete, canExportZip },
        });
        await prisma.auditLog.create({
            data: {
                userId: req.user.id,
                action: 'UPDATE_PERMISSIONS',
                entity: 'RolePermission',
                entityId: String(id),
                details: req.body,
            },
        });
        return res.json(updated);
    }
    catch {
        return res.status(500).json({ error: 'Error actualizando permisos del rol.' });
    }
});
// Listar y crear usuarios del sistema
router.get('/users', rbac_middleware_1.authenticateToken, (0, rbac_middleware_1.checkPermission)('usuarios', 'canView'), async (_req, res) => {
    const users = await prisma.user.findMany({
        select: {
            id: true, fullName: true, documentId: true, email: true,
            position: true, dependency: true, isActive: true, role: true, createdAt: true,
        },
        orderBy: { createdAt: 'desc' },
    });
    return res.json(users);
});
router.post('/users', rbac_middleware_1.authenticateToken, (0, rbac_middleware_1.checkPermission)('usuarios', 'canCreate'), async (req, res) => {
    try {
        const { fullName, documentId, email, password, position, dependency, roleId } = req.body;
        const passwordHash = await bcryptjs_1.default.hash(password || 'Quindio2026*', 10);
        const newUser = await prisma.user.create({
            data: { fullName, documentId, email, passwordHash, position, dependency, roleId: Number(roleId) },
            include: { role: true },
        });
        return res.status(201).json(newUser);
    }
    catch (error) {
        console.error(error);
        return res.status(400).json({ error: 'No se pudo crear el usuario (verifique cédula o correo duplicado).' });
    }
});
exports.default = router;
