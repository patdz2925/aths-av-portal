const express = require('express');
const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');
const QRCode = require('qrcode');

const app = express();
const PORT = process.env.PORT || 3000;
const ADMIN_PIN = process.env.ADMIN_PIN;
const DATA_DIR = path.join(__dirname, 'data');
const DB_PATH = path.join(DATA_DIR, 'db.json');

const sseClients = new Set();

function broadcastUpdate(type, payload = {}) {
  const data = JSON.stringify({ type, ...payload, ts: Date.now() });
  for (const res of sseClients) {
    try {
      res.write(`event: ${type}\ndata: ${data}\n\n`);
    } catch {
      sseClients.delete(res);
    }
  }
}

const BLOCKED_TERMS = [
  'utot', 'tae', 'kalbo', 'tatay mo', 'nanay mo', 'mama mo', 'lolo mo', 'lola mo',
  'puta', 'putang', 'gago', 'gaga', 'tanga', 'bobo', 'boba', 'inutil', 'ulol',
  'tarantado', 'tarantada', 'pakyu', 'kantot', 'jakol', 'tite', 'titi', 'puke',
  'puki', 'bilat', 'burat', 'kupal', 'punyeta', 'leche', 'peste', 'yawa',
  'fuck', 'shit', 'bitch', 'asshole', 'bastard', 'dick', 'pussy', 'cock',
  'whore', 'slut', 'cunt', 'motherfucker', 'nigga', 'nigger', 'faggot', 'retard'
];

function containsInappropriateText(...values) {
  const combined = values
    .map((v) => String(v || '').toLowerCase().replace(/[^a-z0-9\s]/g, ' '))
    .join(' ')
    .replace(/\s+/g, ' ');
  return BLOCKED_TERMS.some((term) => {
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`(^|\\s)${escaped}(\\s|$)`, 'i').test(combined) || (term.includes(' ') && combined.includes(term));
  });
}

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const DEFAULT_DB = {
  nextTicketNumber: 1003,
  inventory: [
    { id: 'hdmi', name: 'HDMI Cable', category: 'Cables', totalQty: 12, icon: 'cable' },
    { id: 'speaker', name: 'Bluetooth / PA Speaker', category: 'Audio', totalQty: 6, icon: 'speaker' },
    { id: 'mic', name: 'Wireless Microphone', category: 'Audio', totalQty: 8, icon: 'mic' },
    { id: 'extension', name: 'Extension Cord', category: 'Power', totalQty: 10, icon: 'plug' },
    { id: 'projector', name: 'LCD Projector', category: 'Display', totalQty: 4, icon: 'projector' },
    { id: 'adapter', name: 'USB-C / VGA Adapter', category: 'Cables', totalQty: 6, icon: 'adapter' },
    { id: 'remote', name: 'TV Remote Control', category: 'Display', totalQty: 8, icon: 'remote' }
  ],
  requests: [
    {
      id: 'req-sample-1',
      ticketCode: 'AV-1001',
      type: 'borrow',
      requesterRole: 'student',
      section: '12-2',
      fullName: 'Sample Student',
      teacherInCharge: 'Mr. Dela Cruz',
      room: 'Room 302',
      items: [
        { id: 'hdmi', name: 'HDMI Cable', qty: 1 },
        { id: 'speaker', name: 'Bluetooth / PA Speaker', qty: 1 }
      ],
      returnTime: '3:30 PM',
      purpose: 'Class presentation',
      status: 'borrowed',
      assignedTech: 'ATecHS Tech 1',
      techNotes: 'Tested and released with power cable.',
      createdAt: new Date(Date.now() - 45 * 60 * 1000).toISOString(),
      updatedAt: new Date(Date.now() - 35 * 60 * 1000).toISOString()
    },
    {
      id: 'req-sample-2',
      ticketCode: 'AV-1002',
      type: 'troubleshoot',
      requesterRole: 'teacher',
      section: 'SHS Faculty',
      fullName: 'Ms. Santos',
      teacherInCharge: 'Ms. Santos',
      room: 'Room 205 (11-1)',
      issueType: 'No Display / HDMI Signal',
      urgency: 'urgent',
      description: 'Classroom TV turns on but shows No Signal when laptop is plugged in.',
      status: 'pending',
      assignedTech: '',
      techNotes: '',
      createdAt: new Date(Date.now() - 12 * 60 * 1000).toISOString(),
      updatedAt: new Date(Date.now() - 12 * 60 * 1000).toISOString()
    }
  ]
};

function ensureDb() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_PATH)) {
    fs.writeFileSync(DB_PATH, JSON.stringify(DEFAULT_DB, null, 2), 'utf8');
  }
}

function readDb() {
  ensureDb();
  const raw = fs.readFileSync(DB_PATH, 'utf8');
  return JSON.parse(raw);
}

function writeDb(data) {
  ensureDb();
  const tmpPath = `${DB_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmpPath, DB_PATH);
}

function isAdmin(req) {
  if (!ADMIN_PIN) return false;
  const pin = req.headers['x-admin-pin'] || req.query.pin;
  return pin === ADMIN_PIN;
}

function computeInventoryWithAvailability(db) {
  const borrowedCounts = {};
  for (const r of db.requests) {
    if (r.type === 'borrow' && (r.status === 'approved' || r.status === 'ready_pickup' || r.status === 'borrowed')) {
      for (const item of r.items || []) {
        borrowedCounts[item.id] = (borrowedCounts[item.id] || 0) + (Number(item.qty) || 1);
      }
    }
  }
  return db.inventory.map((item) => {
    const outQty = borrowedCounts[item.id] || 0;
    return {
      ...item,
      outQty,
      availableQty: Math.max(0, item.totalQty - outQty)
    };
  });
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, school: 'Assumpta Technical High School', creator: 'ATecHS Society' });
});

app.get('/api/events', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();
  res.write(`event: connected\ndata: {"ok":true}\n\n`);

  sseClients.add(res);
  const keepAlive = setInterval(() => {
    try {
      res.write(': ping\n\n');
    } catch {
      clearInterval(keepAlive);
      sseClients.delete(res);
    }
  }, 25000);

  req.on('close', () => {
    clearInterval(keepAlive);
    sseClients.delete(res);
  });
});

app.get('/api/qr', async (req, res) => {
  const text = String(req.query.text || '').trim();
  if (!text) {
    return res.status(400).json({ error: 'Missing text parameter.' });
  }
  try {
    const dataUrl = await QRCode.toDataURL(text, {
      width: 240,
      margin: 1,
      color: { dark: '#1942cc', light: '#ffffff' }
    });
    res.json({ dataUrl });
  } catch (err) {
    res.status(500).json({ error: 'Failed to generate QR code.' });
  }
});

app.get('/api/network-info', (_req, res) => {
  const interfaces = os.networkInterfaces();
  const addresses = [];
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name] || []) {
      if (iface.family === 'IPv4' && !iface.internal) {
        addresses.push({ name, address: iface.address });
      }
    }
  }
  res.json({ port: PORT, addresses });
});

app.get('/api/inventory', (_req, res) => {
  const db = readDb();
  res.json({ inventory: computeInventoryWithAvailability(db) });
});

app.post('/api/admin/verify', (req, res) => {
  if (!ADMIN_PIN) {
    return res.status(503).json({ ok: false, error: 'Admin PIN is not configured on the server.' });
  }
  const { pin } = req.body || {};
  if (pin === ADMIN_PIN) {
    return res.json({ ok: true });
  }
  return res.status(401).json({ ok: false, error: 'Incorrect PIN. Contact ATecHS officers for access.' });
});

app.get('/api/requests/lookup', (req, res) => {
  const code = String(req.query.code || '').trim().toUpperCase();
  const name = String(req.query.name || '').trim().toLowerCase();

  if (!code && !name) {
    return res.status(400).json({ error: 'Provide a Ticket Code or Full Name to look up.' });
  }

  const db = readDb();
  const matches = db.requests
    .filter((r) => {
      if (code && r.ticketCode.toUpperCase() === code) return true;
      if (name && String(r.fullName || '').toLowerCase().includes(name)) return true;
      return false;
    })
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .map(({ cancelToken, ...publicReq }) => publicReq);

  res.json({ requests: matches });
});

app.post('/api/requests', (req, res) => {
  const body = req.body || {};
  const type = body.type === 'troubleshoot' ? 'troubleshoot' : body.type === 'borrow' ? 'borrow' : null;
  const requesterRole = body.requesterRole === 'teacher' ? 'teacher' : 'student';
  const section = String(body.section || '').trim();
  const fullName = String(body.fullName || '').trim();
  const teacherInCharge = String(body.teacherInCharge || '').trim();
  const room = String(body.room || '').trim();

  if (!type) {
    return res.status(400).json({ error: 'Request type must be borrow or troubleshoot.' });
  }
  if (containsInappropriateText(section, fullName, teacherInCharge, room, body.purpose, body.description)) {
    return res.status(400).json({ error: 'Please enter valid, respectful school information. Inappropriate words are not allowed.' });
  }
  if (!section) {
    return res.status(400).json({
      error: requesterRole === 'student' ? 'Section is required (e.g., 11-3 STEM).' : 'Department / Faculty is required.'
    });
  }
  if (requesterRole === 'student' && !/^(7|8|9|10|11|12)\s*[-–]\s*[A-Za-z0-9.\s]{1,20}$/.test(section)) {
    return res.status(400).json({ error: 'Invalid Section format. Use Grade-Section (e.g., 11-3 STEM).' });
  }
  if (!fullName || !/^[A-Za-zÀ-ÿ][A-Za-zÀ-ÿ\s'.-]{2,}$/.test(fullName) || fullName.split(/\s+/).length < 2) {
    return res.status(400).json({ error: 'Please enter your real Full Name (First and Last name, letters only).' });
  }
  if (requesterRole === 'student' && !teacherInCharge) {
    return res.status(400).json({ error: 'Teacher-in-Charge is required when a student submits a request.' });
  }
  if (!room) {
    return res.status(400).json({ error: 'Room or Location is required.' });
  }

  const db = readDb();
  const now = new Date().toISOString();
  const ticketCode = `AV-${db.nextTicketNumber}`;
  db.nextTicketNumber += 1;

  const newRequest = {
    id: `req-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    ticketCode,
    type,
    requesterRole,
    section,
    fullName,
    teacherInCharge: teacherInCharge || (requesterRole === 'teacher' ? fullName : ''),
    room,
    status: 'pending',
    assignedTech: '',
    techNotes: '',
    cancelToken: crypto.randomBytes(12).toString('hex'),
    createdAt: now,
    updatedAt: now
  };

  if (type === 'borrow') {
    const items = Array.isArray(body.items) ? body.items.filter((i) => i && i.name) : [];
    if (items.length === 0) {
      return res.status(400).json({ error: 'Please select at least one equipment item to borrow.' });
    }
    newRequest.items = items.map((i) => ({
      id: String(i.id || i.name).toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      name: String(i.name),
      qty: Math.max(1, Math.min(10, Number(i.qty) || 1))
    }));
    newRequest.returnTime = String(body.returnTime || '').trim() || 'End of Class';
    newRequest.purpose = String(body.purpose || '').trim();
  } else {
    const issueType = String(body.issueType || '').trim();
    if (!issueType) {
      return res.status(400).json({ error: 'Please select the TV / AV issue type.' });
    }
    newRequest.issueType = issueType;
    newRequest.urgency = body.urgency === 'urgent' ? 'urgent' : 'normal';
    newRequest.description = String(body.description || '').trim();
  }

  db.requests.unshift(newRequest);
  writeDb(db);
  broadcastUpdate('requests_updated', { action: 'created', ticketCode, requestType: type });

  res.status(201).json({ request: newRequest });
});

app.get('/api/requests', (req, res) => {
  if (!isAdmin(req)) {
    return res.status(401).json({ error: 'Unauthorized: AV Technician PIN required.' });
  }
  const db = readDb();
  const requests = [...db.requests].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  const inventory = computeInventoryWithAvailability(db);

  const stats = {
    pendingCount: requests.filter((r) => r.status === 'pending').length,
    activeBorrowCount: requests.filter((r) => r.type === 'borrow' && (r.status === 'approved' || r.status === 'ready_pickup' || r.status === 'borrowed')).length,
    activeTroubleshootCount: requests.filter((r) => r.type === 'troubleshoot' && (r.status === 'pending' || r.status === 'in_progress')).length,
    completedCount: requests.filter((r) => r.status === 'returned' || r.status === 'resolved').length
  };

  res.json({ requests, inventory, stats });
});

app.patch('/api/requests/:id', (req, res) => {
  if (!isAdmin(req)) {
    return res.status(401).json({ error: 'Unauthorized: AV Technician PIN required.' });
  }
  const db = readDb();
  const idx = db.requests.findIndex((r) => r.id === req.params.id);
  if (idx === -1) {
    return res.status(404).json({ error: 'Request not found.' });
  }

  const allowedStatuses = ['pending', 'approved', 'ready_pickup', 'borrowed', 'in_progress', 'returned', 'resolved', 'declined', 'cancelled'];
  const { status, assignedTech, techNotes } = req.body || {};

  if (status !== undefined) {
    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({ error: 'Invalid status value.' });
    }
    db.requests[idx].status = status;
  }
  if (assignedTech !== undefined) {
    db.requests[idx].assignedTech = String(assignedTech).trim();
  }
  if (techNotes !== undefined) {
    db.requests[idx].techNotes = String(techNotes).trim();
  }
  db.requests[idx].updatedAt = new Date().toISOString();

  writeDb(db);
  broadcastUpdate('requests_updated', { action: 'updated', id: req.params.id, status: db.requests[idx].status });
  res.json({ request: db.requests[idx] });
});

app.post('/api/requests/:id/cancel', (req, res) => {
  const cancelToken = String((req.body || {}).cancelToken || '').trim();
  const ticketCode = String((req.body || {}).ticketCode || '').trim().toUpperCase();
  const db = readDb();
  const idx = db.requests.findIndex((r) => r.id === req.params.id);
  if (idx === -1) {
    return res.status(404).json({ error: 'Request not found.' });
  }
  const request = db.requests[idx];
  const tokenOk = request.cancelToken && cancelToken && request.cancelToken === cancelToken;
  const legacyOk = !request.cancelToken && ticketCode && request.ticketCode.toUpperCase() === ticketCode;
  if (!tokenOk && !legacyOk) {
    return res.status(403).json({ error: 'Only the device that submitted this request can cancel it.' });
  }
  if (request.status !== 'pending' && request.status !== 'ready_pickup') {
    return res.status(409).json({
      error: 'This request can no longer be cancelled because a technician is already handling it. Please contact the AV Tech.'
    });
  }
  request.status = 'cancelled';
  request.techNotes = request.techNotes || 'Cancelled by requester.';
  request.updatedAt = new Date().toISOString();
  writeDb(db);
  broadcastUpdate('requests_updated', { action: 'cancelled', id: request.id, ticketCode: request.ticketCode });
  res.json({ request });
});

app.delete('/api/requests/:id', (req, res) => {
  if (!isAdmin(req)) {
    return res.status(401).json({ error: 'Unauthorized: AV Technician PIN required.' });
  }
  const db = readDb();
  const next = db.requests.filter((r) => r.id !== req.params.id);
  if (next.length === db.requests.length) {
    return res.status(404).json({ error: 'Request not found.' });
  }
  db.requests = next;
  writeDb(db);
  broadcastUpdate('requests_updated', { action: 'deleted', id: req.params.id });
  res.json({ ok: true });
});

function parseInventoryQty(val) {
  const num = Number(val);
  if (!Number.isFinite(num)) return null;
  return Math.max(0, Math.min(999, Math.round(num)));
}

app.post('/api/inventory', (req, res) => {
  if (!isAdmin(req)) {
    return res.status(401).json({ error: 'Unauthorized: AV Technician PIN required.' });
  }
  const body = req.body || {};
  const name = String(body.name || '').trim();
  const category = String(body.category || 'General').trim() || 'General';
  const totalQty = parseInventoryQty(body.totalQty ?? 1);

  if (!name) {
    return res.status(400).json({ error: 'Equipment name is required.' });
  }
  if (containsInappropriateText(name, category)) {
    return res.status(400).json({ error: 'Inappropriate words are not allowed.' });
  }
  if (totalQty === null) {
    return res.status(400).json({ error: 'Quantity must be a valid number (0–999).' });
  }

  const db = readDb();
  const baseSlug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'item';
  let id = baseSlug;
  if (db.inventory.some((i) => i.id === id)) {
    id = `${baseSlug}-${Date.now().toString(36).slice(-4)}`;
  }

  const item = { id, name, category, totalQty, icon: 'box' };
  db.inventory.push(item);
  writeDb(db);
  broadcastUpdate('requests_updated', { action: 'inventory_updated' });
  res.status(201).json({ item, inventory: computeInventoryWithAvailability(db) });
});

app.patch('/api/inventory/:id', (req, res) => {
  if (!isAdmin(req)) {
    return res.status(401).json({ error: 'Unauthorized: AV Technician PIN required.' });
  }
  const db = readDb();
  const idx = db.inventory.findIndex((i) => i.id === req.params.id);
  if (idx === -1) {
    return res.status(404).json({ error: 'Equipment item not found.' });
  }

  const body = req.body || {};
  if (body.totalQty !== undefined) {
    const qty = parseInventoryQty(body.totalQty);
    if (qty === null) {
      return res.status(400).json({ error: 'Quantity must be a valid number (0–999).' });
    }
    db.inventory[idx].totalQty = qty;
  }
  if (body.name !== undefined) {
    const name = String(body.name).trim();
    if (!name) return res.status(400).json({ error: 'Equipment name cannot be empty.' });
    db.inventory[idx].name = name;
  }
  if (body.category !== undefined) {
    db.inventory[idx].category = String(body.category).trim() || 'General';
  }

  writeDb(db);
  broadcastUpdate('requests_updated', { action: 'inventory_updated' });
  const inventory = computeInventoryWithAvailability(db);
  res.json({ item: inventory[idx], inventory });
});

app.delete('/api/inventory/:id', (req, res) => {
  if (!isAdmin(req)) {
    return res.status(401).json({ error: 'Unauthorized: AV Technician PIN required.' });
  }
  const db = readDb();
  const next = db.inventory.filter((i) => i.id !== req.params.id);
  if (next.length === db.inventory.length) {
    return res.status(404).json({ error: 'Equipment item not found.' });
  }
  db.inventory = next;
  writeDb(db);
  broadcastUpdate('requests_updated', { action: 'inventory_updated' });
  res.json({ ok: true, inventory: computeInventoryWithAvailability(db) });
});

app.listen(PORT, '0.0.0.0', () => {
  ensureDb();
  console.log(`ATHS AV Technician Portal running at http://localhost:${PORT}`);
});
