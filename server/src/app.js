import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cors from 'cors';
import express from 'express';
import accountsRoutes from './routes/accounts.js';
import attendanceRoutes from './routes/attendance.js';
import complianceRoutes from './routes/compliance.js';
import { apiV1Router, devicesRouter } from './routes/devices.js';
import employeesRoutes from './routes/employees.js';
import extrasRoutes from './routes/extras.js';
import leaveRoutes from './routes/leave.js';
import organizationRoutes from './routes/organization.js';
import payrollRoutes from './routes/payroll.js';
import reportingRoutes from './routes/reporting.js';
import tenantsRoutes from './routes/tenants.js';
import workforceRoutes from './routes/workforce.js';
import { MEDIA_ROOT } from './utils/faceStorage.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const CLIENT_DIST = path.resolve(__dirname, '../../client/dist');

export function createApp() {
  const app = express();

  app.use(cors({ origin: true, credentials: true }));
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));

  app.use('/media', express.static(MEDIA_ROOT));

  // Public Hardware & Platform API v1
  app.use('/api/v1', apiV1Router);

  // Authenticated Application Modules
  app.use('/api/tenants', tenantsRoutes);
  app.use('/api/accounts', accountsRoutes);
  app.use('/api/organization', organizationRoutes);
  app.use('/api/employees', employeesRoutes);
  app.use('/api/workforce', workforceRoutes);
  app.use('/api/attendance', attendanceRoutes);
  app.use('/api/devices', devicesRouter);
  app.use('/api/leave', leaveRoutes);
  app.use('/api/payroll', payrollRoutes);
  app.use('/api/compliance', complianceRoutes);
  app.use('/api/reporting', reportingRoutes);
  app.use('/api', extrasRoutes);

  // Serve built React app in production
  if (fs.existsSync(CLIENT_DIST)) {
    app.use(express.static(CLIENT_DIST));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api') || req.path.startsWith('/media')) {
        return next();
      }
      return res.sendFile(path.join(CLIENT_DIST, 'index.html'));
    });
  }

  app.use((err, _req, res, _next) => {
    const status = err.status || (err.code === 11000 ? 400 : 500);
    res.status(status).json({
      detail: err.message || 'Internal server error',
    });
  });

  return app;
}
