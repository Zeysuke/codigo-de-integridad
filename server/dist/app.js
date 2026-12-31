"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const path_1 = __importDefault(require("path"));
const fs_1 = __importDefault(require("fs"));
const dotenv_1 = __importDefault(require("dotenv"));
const auth_routes_1 = __importDefault(require("./routes/auth.routes"));
const docs_routes_1 = __importDefault(require("./routes/docs.routes"));
const tracking_routes_1 = __importDefault(require("./routes/tracking.routes"));
dotenv_1.default.config();
const app = (0, express_1.default)();
const PORT = process.env.PORT || 4000;
app.use((0, cors_1.default)());
app.use(express_1.default.json({ limit: '20mb' }));
app.use(express_1.default.urlencoded({ extended: true }));
// Servir archivos generados y evidencias subidas
app.use('/uploads', express_1.default.static(path_1.default.resolve(__dirname, '../uploads')));
// Rutas de la API REST
app.use('/api/auth', auth_routes_1.default);
app.use('/api/docs', docs_routes_1.default);
app.use('/api/tracking', tracking_routes_1.default);
app.get('/api/health', (_req, res) => {
    res.json({ status: 'OK', system: 'Código de Integridad - Gobernación del Quindío', timestamp: new Date() });
});
// En producción (Hostinger), servir la aplicación compilada de React
const clientDist = path_1.default.resolve(__dirname, '../../client/dist');
if (fs_1.default.existsSync(clientDist)) {
    app.use(express_1.default.static(clientDist));
    app.get('/{*splat}', (_req, res) => {
        res.sendFile(path_1.default.join(clientDist, 'index.html'));
    });
}
app.listen(PORT, () => {
    console.log(`Servidor Código de Integridad (Gobernación del Quindío) corriendo en http://localhost:${PORT}`);
});
