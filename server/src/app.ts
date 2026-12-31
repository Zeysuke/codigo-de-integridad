import express from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import dotenv from 'dotenv';
import authRoutes from './routes/auth.routes';
import docsRoutes from './routes/docs.routes';
import trackingRoutes from './routes/tracking.routes';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json({ limit: '20mb' }));
app.use(express.urlencoded({ extended: true }));

// Servir archivos generados y evidencias subidas
app.use('/uploads', express.static(path.resolve(__dirname, '../uploads')));

// Rutas de la API REST
app.use('/api/auth', authRoutes);
app.use('/api/docs', docsRoutes);
app.use('/api/tracking', trackingRoutes);

app.get('/api/health', (_req, res) => {
  res.json({ status: 'OK', system: 'Código de Integridad - Gobernación del Quindío', timestamp: new Date() });
});

// En producción (Hostinger), servir la aplicación compilada de React
const clientDist = path.resolve(__dirname, '../../client/dist');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get('/{*splat}', (_req, res) => {
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`Servidor Código de Integridad (Gobernación del Quindío) corriendo en http://localhost:${PORT}`);
});