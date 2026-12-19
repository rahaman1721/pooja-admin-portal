import express from 'express';
import cors from 'cors';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import { requireCognitoAuth } from '../api/_authHelper.js';
import { mockScans, mockTrades, mockDisputes, mockUsers } from './data/mockData.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.disable('x-powered-by');
const PORT = process.env.PORT || 5000;

const allowedOrigins = (process.env.CORS_ORIGINS || 'http://localhost:5173,https://pooja.globaltubingscomponents.com,https://pooja-admin-portal.vercel.app')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    return callback(new Error('Origin not allowed by CORS'));
  },
}));
app.use(express.json({ limit: '64kb' }));

async function requireAdminMiddleware(req, res, next) {
  const claims = await requireCognitoAuth(req, res, { requireAdmin: true });
  if (!claims) return;
  req.admin = claims;
  next();
}

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'online',
    service: 'Pooja Coconut Scan AI Admin Backend',
    version: '2.1.0',
    uptimeSeconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});

app.get('/api/dashboard/stats', requireAdminMiddleware, (_req, res) => {
  res.json({
    todayScans: 0,
    todayVolumeQuintals: 0,
    todayValueInr: 0,
    activeDisputesCount: mockDisputes.length,
    activeFarmers: 0,
    activeBuyers: 0,
  });
});

app.get('/api/scans', requireAdminMiddleware, (req, res) => {
  const { grade, search } = req.query;
  let results = [...mockScans];
  if (grade) {
    results = results.filter((s) => s.aiGrade.toLowerCase().includes(String(grade).toLowerCase()));
  }
  if (search) {
    const s = String(search).toLowerCase();
    results = results.filter((item) =>
      item.id.toLowerCase().includes(s) ||
      item.farmerName.toLowerCase().includes(s) ||
      item.location.toLowerCase().includes(s)
    );
  }
  res.json({ count: results.length, scans: results });
});

app.post('/api/quality/override', requireAdminMiddleware, (req, res) => {
  const { scanId, newGrade, overrideReason, inspectorNotes } = req.body || {};
  const scan = mockScans.find((s) => s.id === scanId);
  if (!scan) return res.status(404).json({ error: 'Scan ID not found' });

  scan.previousGrade = scan.aiGrade;
  scan.aiGrade = newGrade;
  scan.status = 'MANUALLY_OVERRIDDEN';
  scan.overrideDetails = {
    newGrade,
    overrideReason,
    inspectorNotes,
    overriddenBy: req.admin.email || req.admin.sub,
    overriddenAt: new Date().toISOString(),
  };

  res.json({
    success: true,
    message: `Batch ${scanId} grade adjusted to ${newGrade}`,
    scan,
  });
});

app.get('/api/trade', requireAdminMiddleware, (_req, res) => {
  res.json({ count: mockTrades.length, trades: mockTrades });
});

app.get('/api/disputes', requireAdminMiddleware, (_req, res) => {
  res.json({ count: mockDisputes.length, disputes: mockDisputes });
});

app.post('/api/disputes/:id/resolve', requireAdminMiddleware, (req, res) => {
  const { id } = req.params;
  const { resolutionAction, notes } = req.body || {};
  const dispute = mockDisputes.find((d) => d.id === id);
  if (!dispute) return res.status(404).json({ error: 'Dispute not found' });

  dispute.status = 'RESOLVED';
  dispute.resolvedAt = new Date().toISOString();
  dispute.resolution = { action: resolutionAction, notes };

  res.json({ success: true, dispute });
});

app.get('/api/users', requireAdminMiddleware, (_req, res) => {
  res.json({ count: mockUsers.length, users: mockUsers });
});

if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, '../dist')));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(__dirname, '../dist/index.html'));
  });
}

if (import.meta.url === `file://${process.argv[1]}`) {
  app.listen(PORT, () => {
    console.log(`[Pooja Admin API] Running on http://localhost:${PORT}`);
  });
}

export default app;
