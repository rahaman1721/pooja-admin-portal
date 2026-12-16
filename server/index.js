const express = require('express');
const cors = require('cors');
const path = require('path');
const { mockScans, mockTrades, mockDisputes, mockUsers } = require('./data/mockData');

const app = express();
const PORT = process.env.PORT || 5000;

const allowedOrigins = (process.env.CORS_ORIGINS || 'http://localhost:5173,https://pooja.globaltubingscomponents.com,https://pooja-admin-ten.vercel.app')
  .split(',')
  .map(s => s.trim())
  .filter(Boolean);

app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    return callback(new Error('Origin not allowed by CORS'));
  },
}));
app.use(express.json());

// 1. HEALTH CHECK
app.get('/api/health', (req, res) => {
  res.json({
    status: 'online',
    service: 'Pooja Coconut Scan AI Admin Backend',
    version: '2.0.0',
    platform: 'Node.js Express Full-Stack API',
    uptimeSeconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString()
  });
});

// 2. AUTHENTICATION (Demo preview button or environment-configured credentials only; no hardcoded passwords)
app.post('/api/auth/login', (req, res) => {
  const { email, password, demo } = req.body || {};
  const envEmail = process.env.ADMIN_DEMO_EMAIL;
  const envPass = process.env.ADMIN_DEMO_PASSWORD;
  const isEnvMatch = Boolean(envEmail && envPass && email === envEmail && password === envPass);

  if (demo === true || isEnvMatch) {
    return res.json({
      success: true,
      mode: demo === true ? 'demo' : 'env',
      admin: {
        id: 'ADM-001',
        name: 'Obaidhur Rahaman (Admin)',
        role: 'Super Administrator',
        permissions: ['READ', 'WRITE', 'QUALITY_OVERRIDE', 'PAYOUT_DISBURSE', 'SETTINGS_MANAGE']
      }
    });
  }
  return res.status(401).json({ error: 'Invalid credentials. Use Quick Demo Access or configured Cognito authentication.' });
});

// 3. EXECUTIVE DASHBOARD STATS
app.get('/api/dashboard/stats', (req, res) => {
  res.json({
    todayScans: 1482,
    todayVolumeQuintals: 428.5,
    todayValueInr: 1842500,
    qualityBreakdown: {
      gradeA: { count: 1014, percent: 68.4, label: 'Grade A (Milling Copra · Premium)' },
      gradeB: { count: 357, percent: 24.1, label: 'Grade B (Edible / Commercial Copra)' },
      gradeC: { count: 111, percent: 7.5, label: 'Grade C (High Moisture / Defective)' }
    },
    escrowLockedInr: 4520000,
    disbursedTodayInr: 1280000,
    activeDisputesCount: mockDisputes.length,
    activeFarmers: 247,
    activeBuyers: 38
  });
});

// 4. SCAN REPORTS
app.get('/api/scans', (req, res) => {
  const { grade, search } = req.query;
  let results = [...mockScans];
  if (grade) {
    results = results.filter(s => s.aiGrade.toLowerCase().includes(grade.toLowerCase()));
  }
  if (search) {
    const s = search.toLowerCase();
    results = results.filter(item => 
      item.id.toLowerCase().includes(s) || 
      item.farmerName.toLowerCase().includes(s) ||
      item.location.toLowerCase().includes(s)
    );
  }
  res.json({ count: results.length, scans: results });
});

// 5. QUALITY OVERRIDE
app.post('/api/quality/override', (req, res) => {
  const { scanId, newGrade, overrideReason, inspectorNotes } = req.body;
  const scan = mockScans.find(s => s.id === scanId);
  if (!scan) return res.status(404).json({ error: 'Scan ID not found' });
  
  scan.previousGrade = scan.aiGrade;
  scan.aiGrade = newGrade;
  scan.status = 'MANUALLY_OVERRIDDEN';
  scan.overrideDetails = {
    newGrade,
    overrideReason,
    inspectorNotes,
    overriddenBy: 'Obaidhur Rahaman (Admin)',
    overriddenAt: new Date().toISOString()
  };

  res.json({
    success: true,
    message: `Batch ${scanId} grade adjusted to ${newGrade}`,
    scan
  });
});

// 6. LIVE B2B TRADES & ORDERS
app.get('/api/trade', (req, res) => {
  res.json({ count: mockTrades.length, trades: mockTrades });
});

// 7. DISPUTES
app.get('/api/disputes', (req, res) => {
  res.json({ count: mockDisputes.length, disputes: mockDisputes });
});

app.post('/api/disputes/:id/resolve', (req, res) => {
  const { id } = req.params;
  const { resolutionAction, notes } = req.body;
  const dispute = mockDisputes.find(d => d.id === id);
  if (!dispute) return res.status(404).json({ error: 'Dispute not found' });
  
  dispute.status = 'RESOLVED';
  dispute.resolvedAt = new Date().toISOString();
  dispute.resolution = { action: resolutionAction, notes };

  res.json({ success: true, dispute });
});

// 8. USER DIRECTORY
app.get('/api/users', (req, res) => {
  res.json({ count: mockUsers.length, users: mockUsers });
});

// 9. SERVE CLIENT IN PRODUCTION
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, '../dist')));
  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '../dist/index.html'));
  });
}

// START SERVER
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`[Pooja Admin API] Running on http://localhost:${PORT}`);
  });
}

module.exports = app;
