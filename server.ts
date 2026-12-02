import express from 'express';
import fs from 'fs';
import path from 'path';
import {
  deleteAppointment,
  deleteInvoice,
  deletePatient,
  deleteService,
  deleteStaff,
  importDb,
  loadDb,
  recordInvoicePayment,
  resetDb,
  updateSettings,
  upsertAppointment,
  upsertInvoice,
  upsertPatient,
  upsertService,
  upsertStaff,
} from './server/store.ts';

function parseId(raw: string): number | null {
  const n = Number(raw);
  return Number.isInteger(n) && n > 0 ? n : null;
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '5mb' }));

  // Health / full snapshot
  app.get('/api/clinic', (_req, res) => {
    try {
      res.json(loadDb());
    } catch {
      res.status(500).json({ error: 'Failed to load clinic database.' });
    }
  });

  // Patients
  app.post('/api/patients', (req, res) => {
    try {
      const created = upsertPatient(req.body ?? {});
      res.status(201).json(created);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Invalid patient payload.' });
    }
  });

  app.put('/api/patients/:id', (req, res) => {
    const id = parseId(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid patient ID.' });
    try {
      const updated = upsertPatient(req.body ?? {}, id);
      res.json(updated);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Failed to update patient.' });
    }
  });

  app.delete('/api/patients/:id', (req, res) => {
    const id = parseId(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid patient ID.' });
    try {
      deletePatient(id);
      res.json({ ok: true });
    } catch (err) {
      res.status(404).json({ error: err instanceof Error ? err.message : 'Patient not found.' });
    }
  });

  // Staff
  app.post('/api/staff', (req, res) => {
    try {
      const created = upsertStaff(req.body ?? {});
      res.status(201).json(created);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Invalid staff payload.' });
    }
  });

  app.put('/api/staff/:id', (req, res) => {
    const id = parseId(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid staff ID.' });
    try {
      const updated = upsertStaff(req.body ?? {}, id);
      res.json(updated);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Failed to update staff member.' });
    }
  });

  app.delete('/api/staff/:id', (req, res) => {
    const id = parseId(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid staff ID.' });
    try {
      deleteStaff(id);
      res.json({ ok: true });
    } catch (err) {
      res.status(404).json({ error: err instanceof Error ? err.message : 'Staff member not found.' });
    }
  });

  // Services
  app.post('/api/services', (req, res) => {
    try {
      const created = upsertService(req.body ?? {});
      res.status(201).json(created);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Invalid service payload.' });
    }
  });

  app.put('/api/services/:id', (req, res) => {
    const id = parseId(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid service ID.' });
    try {
      const updated = upsertService(req.body ?? {}, id);
      res.json(updated);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Failed to update service.' });
    }
  });

  app.delete('/api/services/:id', (req, res) => {
    const id = parseId(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid service ID.' });
    try {
      deleteService(id);
      res.json({ ok: true });
    } catch (err) {
      res.status(404).json({ error: err instanceof Error ? err.message : 'Service not found.' });
    }
  });

  // Appointments
  app.post('/api/appointments', (req, res) => {
    try {
      const created = upsertAppointment(req.body ?? {});
      res.status(201).json(created);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Invalid appointment payload.' });
    }
  });

  app.put('/api/appointments/:id', (req, res) => {
    const id = parseId(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid appointment ID.' });
    try {
      const updated = upsertAppointment(req.body ?? {}, id);
      res.json(updated);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Failed to update appointment.' });
    }
  });

  app.delete('/api/appointments/:id', (req, res) => {
    const id = parseId(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid appointment ID.' });
    try {
      deleteAppointment(id);
      res.json({ ok: true });
    } catch (err) {
      res.status(404).json({ error: err instanceof Error ? err.message : 'Appointment not found.' });
    }
  });

  // Invoices & Payments
  app.post('/api/invoices', (req, res) => {
    try {
      const created = upsertInvoice(req.body ?? {});
      res.status(201).json(created);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Invalid invoice payload.' });
    }
  });

  app.put('/api/invoices/:id', (req, res) => {
    const id = parseId(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid invoice ID.' });
    try {
      const updated = upsertInvoice(req.body ?? {}, id);
      res.json(updated);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Failed to update invoice.' });
    }
  });

  app.post('/api/invoices/:id/payments', (req, res) => {
    const id = parseId(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid invoice ID.' });
    try {
      const amount = Number(req.body?.amount);
      const updated = recordInvoicePayment(id, amount);
      res.json(updated);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Failed to record payment.' });
    }
  });

  app.delete('/api/invoices/:id', (req, res) => {
    const id = parseId(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid invoice ID.' });
    try {
      deleteInvoice(id);
      res.json({ ok: true });
    } catch (err) {
      res.status(404).json({ error: err instanceof Error ? err.message : 'Invoice not found.' });
    }
  });

  // Settings, Backup & Restore
  app.put('/api/settings', (req, res) => {
    try {
      const updated = updateSettings(req.body ?? {});
      res.json(updated);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Failed to save settings.' });
    }
  });

  app.post('/api/import', (req, res) => {
    try {
      const db = importDb(req.body);
      res.json(db);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Invalid backup file.' });
    }
  });

  app.post('/api/reset', (_req, res) => {
    try {
      const db = resetDb();
      res.json(db);
    } catch {
      res.status(500).json({ error: 'Failed to reset clinic data.' });
    }
  });

  const distDir = path.resolve(process.cwd(), 'dist');
  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(distDir);

  if (isProd) {
    app.use(express.static(distDir));
    app.get('*path', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Clinic Manager server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
