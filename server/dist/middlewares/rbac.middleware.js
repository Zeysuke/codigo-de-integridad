"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.checkPermission = exports.authenticateToken = void 0;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const client_1 = require("@prisma/client");
const prisma = new client_1.PrismaClient();
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    if (!token) {
        return res.status(401).json({ error: 'Acceso denegado. Token no proporcionado.' });
    }
    try {
        const secret = process.env.JWT_SECRET || 'gobernacion_quindio_integridad_2026_secret_key';
        const decoded = jsonwebtoken_1.default.verify(token, secret);
        req.user = decoded;
        next();
    }
    catch {
        return res.status(403).json({ error: 'Token inválido o expirado.' });
    }
};
exports.authenticateToken = authenticateToken;
const checkPermission = (moduleName, action) => {
    return async (req, res, next) => {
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
        }
        catch (error) {
            console.error('Error verificando permisos RBAC:', error);
            return res.status(500).json({ error: 'Error interno al validar permisos.' });
        }
    };
};
exports.checkPermission = checkPermission;
