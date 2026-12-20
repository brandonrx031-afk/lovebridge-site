require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const path = require('path');
const { initDB, getState, saveState, getStorageMode } = require('./db');

const app = express();
app.set('trust proxy', 1);

const PORT = process.env.PORT || 8080;
const JWT_SECRET = process.env.JWT_SECRET || 'dev-fallback-jwt-secret-change-in-prod';
const ADMIN_KEY = process.env.ADMIN_KEY || '';

// 1. Security & Body Parsing Middleware
app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// 2. CORS Configuration (allows same-origin, Render, InfinityFree, and configured FRONTEND_URL)
const extraOrigins = String(process.env.FRONTEND_URL || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);
const allowedOrigins = new Set([
  'http://localhost:3000',
  'http://localhost:8080',
  `http://localhost:${PORT}`,
  process.env.BASE_URL,
  process.env.RENDER_EXTERNAL_URL,
  ...extraOrigins
].filter(Boolean));

app.use((req, res, next) => {
  const host = req.get('host');
  const dynamicAllowed = new Set(allowedOrigins);
  if (host) {
    dynamicAllowed.add(`https://${host}`);
    dynamicAllowed.add(`http://${host}`);
  }
  return cors({
    origin(origin, callback) {
      if (
        !origin ||
        dynamicAllowed.has(origin) ||
        /^https:\/\/[a-z0-9-]+\.onrender\.com$/i.test(origin) ||
        /^https?:\/\/[a-z0-9.-]+\.(infinityfreeapp\.com|epizy\.com|rf\.gd)$/i.test(origin) ||
        /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)
      ) {
        return callback(null, true);
      }
      return callback(new Error('Not allowed by CORS'));
    },
    credentials: true
  })(req, res, next);
});

// 3. Rate Limiting (skip high-frequency SSE stream)
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  skip: (req) => req.path === '/stream'
});
app.use('/api/', limiter);

// 4. Static Frontend Routes (Block server/config/data files first)
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.get('/manifest.json', (req, res) => {
  res.sendFile(path.join(__dirname, 'manifest.json'));
});

app.use([
  '/server.js',
  '/server.js.bak',
  '/db.js',
  '/data',
  '/package.json',
  '/package-lock.json',
  '/vercel.json',
  '/.env',
  '/.env.local',
  '/.env.example'
], (req, res) => {
  res.status(404).end();
});

app.use(express.static(path.join(__dirname, 'public')));
app.use(express.static(__dirname));

// 5. Ensure storage layer is initialized (MongoDB or local JSON fallback)
app.use('/api', async (req, res, next) => {
  try {
    await initDB();
    return next();
  } catch (err) {
    console.error('Storage initialization error:', err);
    return res.status(500).json({ error: 'Storage initialization failed' });
  }
});

// ---- SSE Live Stream Registry ----
const sseClients = new Map();

function sendEvent(uid, event, data) {
  const set = sseClients.get(Number(uid));
  if (!set) return;
  const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
  for (const res of set) {
    try {
      res.write(payload);
    } catch (_) {}
  }
}

function broadcastEvent(event, data) {
  const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
  for (const set of sseClients.values()) {
    for (const res of set) {
      try {
        res.write(payload);
      } catch (_) {}
    }
  }
}

// ---- Helpers ----
function signToken(uid) {
  return jwt.sign({ uid }, JWT_SECRET, { expiresIn: '30d' });
}

function isUserOnline(u) {
  if (sseClients.has(Number(u.id)) && sseClients.get(Number(u.id)).size > 0) return true;
  if (u.isSugarMummy && u.online) return true;
  if (!u.online) return false;
  return u.lastSeenAt && Date.now() - Date.parse(u.lastSeenAt) < 15 * 60 * 1000;
}

function isPremium(u) {
  return Boolean(u.premium_until && Date.parse(u.premium_until) > Date.now());
}

function isBoosted(u) {
  return Boolean(u.boost_until && Date.parse(u.boost_until) > Date.now());
}

function normalizeWhatsAppPhone(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  if (/^0[17]\d{8}$/.test(digits)) return '254' + digits.slice(1);
  return digits;
}

function sanitizeUser(u) {
  return {
    id: u.id,
    name: u.name,
    age: u.age,
    gender: u.gender,
    seeking: u.seeking,
    country: u.country,
    city: u.city,
    bio: u.bio || '',
    interests: u.interests || [],
    height: u.height || '',
    religion: u.religion || '',
    goal: u.goal || '',
    languages: u.languages || [],
    photos: u.photos || [],
    verified: Boolean(u.verified),
    email_ok: Boolean(u.email_ok),
    premium: isPremium(u),
    premium_until: u.premium_until,
    boosted: isBoosted(u),
    ref_code: u.ref_code,
    online: isUserOnline(u),
    isSugarMummy: Boolean(u.isSugarMummy),
    vipTier: u.vipTier || '',
    allowanceNote: u.allowanceNote || '',
    createdAt: u.createdAt
  };
}

function profileStrength(u) {
  const fields = [
    u.photos && u.photos.length > 0,
    Boolean(u.bio),
    u.interests && u.interests.length > 0,
    Boolean(u.city),
    Boolean(u.height),
    Boolean(u.religion),
    Boolean(u.goal),
    u.languages && u.languages.length > 0,
    Boolean(u.email_ok),
    Boolean(u.verified)
  ];
  const keys = ['photo', 'bio', 'interests', 'city', 'height', 'religion', 'goal', 'languages', 'email', 'selfie'];
  const todo = [];
  let done = 0;
  fields.forEach((ok, idx) => {
    if (ok) done++;
    else todo.push(keys[idx]);
  });
  return { strength: Math.round((done / fields.length) * 100), todo };
}

function compatibilityScore(me, other) {
  let score = 68;
  if (me && other) {
    if (me.country && me.country === other.country) score += 10;
    const myInt = new Set((me.interests || []).map((s) => String(s).toLowerCase()));
    const shared = (other.interests || []).filter((s) => myInt.has(String(s).toLowerCase())).length;
    score += Math.min(20, shared * 7);
  }
  return Math.min(99, score);
}

async function auth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : req.query.t;
  if (!token) return res.status(401).json({ error: 'Please log in' });
  try {
    const decoded = jwt.verify(String(token), JWT_SECRET);
    const state = await getState();
    const user = state.users.find((u) => Number(u.id) === Number(decoded.uid));
    if (!user || user.banned) {
      return res.status(401).json({ error: 'Session expired. Please log in again.' });
    }
    user.online = true;
    user.lastSeenAt = new Date().toISOString();
    req.uid = user.id;
    req.user = user;
    req.state = state;
    return next();
  } catch (_) {
    return res.status(401).json({ error: 'Invalid or expired session' });
  }
}

function requireAdmin(req, res, next) {
  const key = req.headers['x-admin-key'];
  if (!ADMIN_KEY) {
    return res.status(503).json({ error: 'ADMIN_KEY is not configured on the server' });
  }
  if (!key || key !== ADMIN_KEY) {
    return res.status(403).json({ error: 'Invalid admin key' });
  }
  return next();
}

// ---- Health & Public ----
app.get('/healthz', (req, res) => {
  res.json({ status: 'ok' });
});

app.get('/api/health', async (req, res) => {
  await initDB();
  res.json({
    status: 'ok',
    storage: getStorageMode(),
    environment: process.env.NODE_ENV || 'development'
  });
});

app.get('/api/public', (req, res) => {
  res.json({
    brand: 'LoveBridge International',
    payName: process.env.PAY_NAME || 'LoveBridge International'
  });
});

app.get('/api/public-members', async (req, res) => {
  const state = await getState();
  const gender = req.query.gender ? String(req.query.gender) : '';
  const country = req.query.country ? String(req.query.country) : '';
  const list = (state.users || [])
    .filter((u) => !u.banned && !u.isSugarMummy)
    .map(sanitizeUser)
    .filter((u) => (!gender || u.gender === gender) && (!country || u.country === country))
    .sort((a, b) => Number(b.online) - Number(a.online) || Date.parse(b.createdAt || 0) - Date.parse(a.createdAt || 0));
  res.json(list);
});

// ---- Auth Routes ----
app.post('/api/register', async (req, res) => {
  const { signupMode, name, gender, seeking, age, country, city, email, phone, bio, password, photos, agree, ref } = req.body || {};
  const isWhatsAppMode = signupMode === 'whatsapp';
  if (!name || !password || (!isWhatsAppMode && !email)) {
    return res.status(400).json({ error: 'Name, email/WhatsApp and password are required.' });
  }
  const rawPhone = String(phone || '').trim();
  const waPhone = normalizeWhatsAppPhone(rawPhone);
  if (waPhone.length < 9) {
    return res.status(400).json({ error: 'Please enter a valid phone / WhatsApp number.' });
  }
  if (Number(age) < 18) {
    return res.status(400).json({ error: 'You must be 18 or older to join.' });
  }
  if (!agree) {
    return res.status(400).json({ error: 'Please confirm you are 18+ and accept the Terms.' });
  }
  if (String(password).length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters.' });
  }

  const state = await getState();
  const normalizedEmail = email
    ? String(email).trim().toLowerCase()
    : `wa_${waPhone}@whatsapp.lovebridge.local`;
  if (state.users.some((u) => u.email === normalizedEmail)) {
    return res.status(409).json({ error: 'An account with that email already exists.' });
  }
  if (isWhatsAppMode && state.users.some((u) => (u.whatsappPhone || normalizeWhatsAppPhone(u.phone)) === waPhone)) {
    return res.status(409).json({ error: 'An account with that WhatsApp number already exists.' });
  }

  const id = state.nextId++;
  const passwordHash = await bcrypt.hash(String(password), 10);
  const autoConfirm = isWhatsAppMode || !process.env.SMTP_HOST;
  const uploadedPhotoIds = [];
  if (Array.isArray(photos)) {
    photos.slice(0, 6).forEach((dataUrl, idx) => {
      if (typeof dataUrl === 'string' && dataUrl.startsWith('data:image/')) {
        const pid = Date.now() + idx;
        state.photos.push({
          id: pid,
          uid: id,
          name: String(name).trim(),
          dataUrl,
          ts: new Date().toISOString()
        });
        uploadedPhotoIds.push(pid);
      }
    });
  }

  const newUser = {
    id,
    name: String(name).trim(),
    age: Number(age) || 25,
    gender: gender || 'Woman',
    seeking: seeking || (gender === 'Man' ? 'Woman' : 'Man'),
    country: country || 'Kenya',
    city: city || '',
    email: normalizedEmail,
    phone: rawPhone,
    whatsappPhone: waPhone,
    signupMode: isWhatsAppMode ? 'whatsapp' : 'email',
    passwordHash,
    bio: String(bio || '').trim().slice(0, 400),
    interests: [],
    height: '',
    religion: '',
    goal: 'Long-term relationship',
    languages: ['English'],
    photos: uploadedPhotoIds,
    verified: false,
    email_ok: autoConfirm,
    premium_until: null,
    boost_until: null,
    ref_code: 'LBI' + id,
    referred_by: ref || null,
    online: true,
    lastSeenAt: new Date().toISOString(),
    createdAt: new Date().toISOString()
  };

  if (ref) {
    const referrer = state.users.find((u) => u.ref_code === String(ref).trim());
    if (referrer) {
      const bonusEnd = new Date(Date.now() + 3 * 86400000).toISOString();
      referrer.premium_until = bonusEnd;
      newUser.premium_until = bonusEnd;
    }
  }

  state.users.push(newUser);
  await saveState(state);

  broadcastEvent('presence', {
    type: 'member_joined',
    user: sanitizeUser(newUser)
  });

  const token = signToken(newUser.id);
  res.status(201).json({ token, user: sanitizeUser(newUser) });
});

app.post('/api/login', async (req, res) => {
  const { identifier, email, password } = req.body || {};
  const loginId = String(identifier || email || '').trim();
  if (!loginId || !password) {
    return res.status(400).json({ error: 'Email or WhatsApp number and password are required.' });
  }
  const state = await getState();
  const normalizedEmail = loginId.toLowerCase();
  const normalizedPhone = normalizeWhatsAppPhone(loginId);
  const user = state.users.find(
    (u) =>
      u.email === normalizedEmail ||
      (normalizedPhone.length >= 9 && (u.whatsappPhone || normalizeWhatsAppPhone(u.phone)) === normalizedPhone)
  );
  if (!user || !user.passwordHash) {
    return res.status(401).json({ error: 'Invalid login details.' });
  }
  const match = await bcrypt.compare(String(password), user.passwordHash);
  if (!match) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }
  if (user.banned) {
    return res.status(403).json({ error: 'This account has been suspended.' });
  }
  if (!user.email_ok) {
    return res.status(403).json({ error: 'Please confirm your email first.', unconfirmed: true });
  }

  user.online = true;
  user.lastSeenAt = new Date().toISOString();
  await saveState(state);

  broadcastEvent('presence', {
    type: 'member_online',
    user: sanitizeUser(user)
  });

  res.json({ token: signToken(user.id), user: sanitizeUser(user) });
});

app.post('/api/resend-confirmation', async (req, res) => {
  const state = await getState();
  const normalizedEmail = String((req.body && req.body.email) || '').trim().toLowerCase();
  const user = state.users.find((u) => u.email === normalizedEmail);
  if (user && !process.env.SMTP_HOST) {
    user.email_ok = true;
    await saveState(state);
  }
  res.json({ ok: true });
});

app.post('/api/forgot', (req, res) => {
  res.json({ ok: true });
});

app.post('/api/reset', (req, res) => {
  res.status(400).json({ error: 'Invalid or expired reset token.' });
});

// ---- SSE Real-time Stream ----
app.get('/api/stream', auth, (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  const uid = Number(req.uid);
  if (!sseClients.has(uid)) sseClients.set(uid, new Set());
  sseClients.get(uid).add(res);

  res.write(`event: ready\ndata: ${JSON.stringify({ uid })}\n\n`);
  broadcastEvent('presence', { type: 'online_change', uid, online: true });

  const keepAlive = setInterval(() => {
    try {
      res.write(': ping\n\n');
    } catch (_) {}
  }, 25000);

  req.on('close', async () => {
    clearInterval(keepAlive);
    const set = sseClients.get(uid);
    if (set) {
      set.delete(res);
      if (set.size === 0) {
        sseClients.delete(uid);
        try {
          const state = await getState();
          const u = state.users.find((x) => Number(x.id) === uid);
          if (u) {
            u.online = false;
            u.lastSeenAt = new Date().toISOString();
            await saveState(state);
          }
        } catch (_) {}
        broadcastEvent('presence', { type: 'online_change', uid, online: false });
      }
    }
  });
});

// ---- Authenticated Member Endpoints ----
app.get('/api/me', auth, async (req, res) => {
  await saveState(req.state);
  res.json(sanitizeUser(req.user));
});

app.put('/api/me', auth, async (req, res) => {
  const b = req.body || {};
  const u = req.user;
  if (b.name) u.name = String(b.name).trim();
  if (b.bio !== undefined) u.bio = String(b.bio);
  if (Array.isArray(b.interests)) u.interests = b.interests.slice(0, 12);
  if (b.city !== undefined) u.city = String(b.city);
  if (b.country !== undefined) u.country = String(b.country);
  if (b.height !== undefined) u.height = String(b.height);
  if (b.religion !== undefined) u.religion = String(b.religion);
  if (b.goal !== undefined) u.goal = String(b.goal);
  if (Array.isArray(b.languages)) u.languages = b.languages.slice(0, 8);
  await saveState(req.state);
  res.json(sanitizeUser(u));
});

app.get('/api/me/export', auth, (req, res) => {
  const state = req.state;
  const uid = req.uid;
  const payload = {
    user: sanitizeUser(req.user),
    likes: state.likes.filter((l) => l.from === uid || l.to === uid),
    messages: state.messages.filter((m) => m.fromu === uid || m.tou === uid),
    payments: state.payments.filter((p) => p.uid === uid),
    confessions: state.confessions.filter((c) => c.userId === uid)
  };
  res.setHeader('Content-Disposition', 'attachment; filename="my-data.json"');
  res.json(payload);
});

app.post('/api/me/delete', auth, async (req, res) => {
  const pw = req.body && req.body.password;
  if (!pw || !(await bcrypt.compare(String(pw), req.user.passwordHash))) {
    return res.status(403).json({ error: 'Incorrect password.' });
  }
  const state = req.state;
  const uid = req.uid;
  state.users = state.users.filter((u) => u.id !== uid);
  state.likes = state.likes.filter((l) => l.from !== uid && l.to !== uid);
  state.messages = state.messages.filter((m) => m.fromu !== uid && m.tou !== uid);
  state.blocks = state.blocks.filter((b) => b.from !== uid && b.to !== uid);
  await saveState(state);
  res.json({ ok: true });
});

app.post('/api/resend-verification', auth, async (req, res) => {
  req.user.email_ok = true;
  await saveState(req.state);
  res.json({ ok: true });
});

app.get('/api/dashboard', auth, async (req, res) => {
  const state = req.state;
  const uid = req.uid;
  const likesIn = state.likes.filter((l) => l.to === uid).length;
  const myLikes = new Set(state.likes.filter((l) => l.from === uid).map((l) => l.to));
  const matches = state.likes.filter((l) => l.to === uid && myLikes.has(l.from)).length;
  const weekAgo = Date.now() - 7 * 86400000;
  const msgs = state.messages.filter((m) => (m.fromu === uid || m.tou === uid) && Date.parse(m.ts) >= weekAgo).length;
  const { strength, todo } = profileStrength(req.user);
  const payments = state.payments.filter((p) => p.uid === uid).slice(-10).reverse();
  const warnings = (state.warnings || []).filter((w) => w.uid === uid);
  const certificates = (state.certificates || []).filter((c) => c.memberOneId === uid || c.memberTwoId === uid);

  await saveState(state);
  res.json({
    user: sanitizeUser(req.user),
    likes: likesIn,
    matches,
    msgs,
    strength,
    todo,
    payments,
    warnings,
    certificates,
    boost: isBoosted(req.user)
  });
});

// ---- Live Browse & Discover ----
app.get('/api/browse', auth, (req, res) => {
  const state = req.state;
  const uid = req.uid;
  const blocked = new Set(
    state.blocks.filter((b) => b.from === uid || b.to === uid).flatMap((b) => [b.from, b.to])
  );
  const verifiedOnly = req.query.verified === '1';
  const onlineOnly = req.query.online === '1';
  const country = req.query.country ? String(req.query.country) : '';

  if ((verifiedOnly || onlineOnly) && !isPremium(req.user)) {
    return res.status(402).json({ error: 'Upgrade to Plus to filter by verified or online members.' });
  }

  const list = state.users
    .filter((u) => u.id !== uid && !u.banned && !blocked.has(u.id))
    .map((u) => ({
      ...sanitizeUser(u),
      score: compatibilityScore(req.user, u)
    }))
    .filter((u) => (!verifiedOnly || u.verified) && (!onlineOnly || u.online) && (!country || u.country === country))
    .sort((a, b) => Number(b.boosted) - Number(a.boosted) || Number(b.online) - Number(a.online) || b.score - a.score);

  res.json(list);
});

app.get('/api/live-members', auth, (req, res) => {
  const state = req.state;
  const uid = req.uid;
  const gender = req.query.gender ? String(req.query.gender) : '';
  const country = req.query.country ? String(req.query.country) : '';
  const onlineOnly = req.query.online === '1';

  const blocked = new Set(
    state.blocks.filter((b) => b.from === uid || b.to === uid).flatMap((b) => [b.from, b.to])
  );

  const liveUsers = state.users
    .filter((u) => !u.banned && !blocked.has(u.id))
    .map((u) => ({
      ...sanitizeUser(u),
      isMe: Number(u.id) === Number(uid),
      score: compatibilityScore(req.user, u)
    }))
    .sort((a, b) => Number(b.online) - Number(a.online) || Date.parse(b.createdAt || 0) - Date.parse(a.createdAt || 0));

  const onlineCount = liveUsers.filter((u) => u.online).length;
  const filteredMembers = liveUsers.filter(
    (u) => (!gender || u.gender === gender) && (!country || u.country === country) && (!onlineOnly || u.online)
  );

  res.json({
    onlineCount,
    totalJoined: liveUsers.length,
    members: filteredMembers
  });
});

// ---- Sugar Mummies VIP Directory ----
app.get('/api/sugarmummies', auth, (req, res) => {
  const state = req.state;
  const country = req.query.country ? String(req.query.country) : '';
  const onlineOnly = req.query.online === '1';

  const list = state.users
    .filter((u) => u.isSugarMummy && !u.banned)
    .map((u) => ({
      ...sanitizeUser(u),
      score: compatibilityScore(req.user, u)
    }))
    .filter((u) => (!country || u.country === country) && (!onlineOnly || u.online))
    .sort((a, b) => Number(b.online) - Number(a.online));

  res.json(list);
});

// ---- Likes, Inbox, Chat ----
app.post('/api/like/:id', auth, async (req, res) => {
  const targetId = Number(req.params.id);
  const state = req.state;
  if (targetId === req.uid) return res.status(400).json({ error: 'Cannot like yourself.' });

  const exists = state.likes.some((l) => l.from === req.uid && l.to === targetId);
  if (!exists) {
    state.likes.push({ from: req.uid, to: targetId, ts: new Date().toISOString() });
    await saveState(state);
    sendEvent(targetId, 'like', { from: req.uid, name: req.user.name });
  }

  const mutual = state.likes.some((l) => l.from === targetId && l.to === req.uid);
  if (mutual) {
    sendEvent(targetId, 'match', { with: req.uid, name: req.user.name });
  }
  res.json({ ok: true, match: mutual });
});

app.get('/api/likedme', auth, (req, res) => {
  if (!isPremium(req.user)) {
    return res.status(402).json({ error: 'Upgrade to Plus to see who liked you.' });
  }
  const state = req.state;
  const likerIds = new Set(state.likes.filter((l) => l.to === req.uid).map((l) => l.from));
  const list = state.users.filter((u) => likerIds.has(u.id)).map(sanitizeUser);
  res.json(list);
});

app.get('/api/inbox', auth, (req, res) => {
  const state = req.state;
  const uid = req.uid;
  const threads = new Map();
  for (const m of state.messages) {
    if (m.fromu !== uid && m.tou !== uid) continue;
    const otherId = m.fromu === uid ? m.tou : m.fromu;
    threads.set(otherId, m);
  }
  const result = [];
  for (const [otherId, lastMsg] of threads.entries()) {
    const other = state.users.find((u) => u.id === otherId);
    if (other) {
      result.push({ id: other.id, name: other.name, body: lastMsg.body, ts: lastMsg.ts });
    }
  }
  result.sort((a, b) => Date.parse(b.ts) - Date.parse(a.ts));
  res.json(result);
});

app.get('/api/messages/:id', auth, (req, res) => {
  const otherId = Number(req.params.id);
  const state = req.state;
  const list = state.messages.filter(
    (m) => (m.fromu === req.uid && m.tou === otherId) || (m.fromu === otherId && m.tou === req.uid)
  );
  const dayAgo = Date.now() - 86400000;
  const sentToday = state.messages.filter((m) => m.fromu === req.uid && Date.parse(m.ts) >= dayAgo).length;
  const premium = isPremium(req.user);
  const liked = state.likes.some((l) => l.from === req.uid && l.to === otherId);
  const target = state.users.find((u) => Number(u.id) === otherId);
  const waDigits = target ? (target.whatsappPhone || normalizeWhatsAppPhone(target.phone || '')) : '';
  const unlockedWhatsapp = premium && liked && waDigits
    ? { phone: target.phone || ('+' + waDigits), whatsappPhone: waDigits, waUrl: 'https://wa.me/' + waDigits }
    : null;
  res.json({
    messages: list,
    premium,
    remaining: premium ? null : Math.max(0, 3 - sentToday),
    liked,
    unlockedWhatsapp
  });
});

app.get('/api/unlock-whatsapp/:id', auth, (req, res) => {
  const targetId = Number(req.params.id);
  const state = req.state;
  if (!isPremium(req.user)) {
    return res.status(402).json({ error: 'Upgrade to Plus or Premium to unlock WhatsApp numbers.' });
  }
  const liked = state.likes.some((l) => l.from === req.uid && l.to === targetId);
  if (!liked) {
    return res.status(400).json({ error: 'Like this profile first to unlock their WhatsApp number.' });
  }
  const target = state.users.find((u) => Number(u.id) === targetId);
  if (!target) return res.status(404).json({ error: 'Member not found.' });
  const waDigits = target.whatsappPhone || normalizeWhatsAppPhone(target.phone || '');
  if (!waDigits) {
    return res.status(404).json({ error: 'This member has not added a WhatsApp number yet.' });
  }
  res.json({
    name: target.name,
    phone: target.phone || ('+' + waDigits),
    whatsappPhone: waDigits,
    waUrl: `https://wa.me/${waDigits}?text=${encodeURIComponent(`Hi ${target.name}, I connected with you on LoveBridge International!`)}`
  });
});

app.post('/api/messages/:id', auth, async (req, res) => {
  const otherId = Number(req.params.id);
  const body = String((req.body && req.body.body) || '').trim();
  if (!body) return res.status(400).json({ error: 'Message cannot be empty.' });

  const state = req.state;
  const dayAgo = Date.now() - 86400000;
  const sentToday = state.messages.filter((m) => m.fromu === req.uid && Date.parse(m.ts) >= dayAgo).length;
  const premium = isPremium(req.user);

  if (!premium && sentToday >= 3) {
    return res.status(402).json({ error: 'You have reached your 3 free messages. Upgrade to Plus or Premium to continue messaging.' });
  }

  const flag = /\b(mpesa|m-pesa|send money|till|paybill|airtime|loan|invest)\b|07\d{8}/i.test(body);
  const msg = {
    id: Date.now(),
    fromu: req.uid,
    tou: otherId,
    body,
    flag,
    ts: new Date().toISOString()
  };
  state.messages.push(msg);

  if (flag) {
    const recentFlagged = state.messages.filter((m) => m.fromu === req.uid && m.flag && Date.parse(m.ts) >= dayAgo).length;
    if (recentFlagged >= 3) {
      state.reports.push({
        id: state.reports.length + 1,
        by: 0,
        against: req.uid,
        reason: 'Automatic alert: 3 flagged money/contact messages in 24h',
        ts: new Date().toISOString()
      });
    }
  }

  await saveState(state);
  sendEvent(otherId, 'msg', { from: req.uid, name: req.user.name, body, flag });
  const newCount = sentToday + 1;
  res.json({
    ok: true,
    message: msg,
    premium,
    remaining: premium ? null : Math.max(0, 3 - newCount),
    limitReached: !premium && newCount >= 3
  });
});

app.post('/api/typing/:id', auth, (req, res) => {
  sendEvent(Number(req.params.id), 'typing', { from: req.uid });
  res.json({ ok: true });
});

app.post('/api/block/:id', auth, async (req, res) => {
  const targetId = Number(req.params.id);
  const state = req.state;
  if (!state.blocks.some((b) => b.from === req.uid && b.to === targetId)) {
    state.blocks.push({ from: req.uid, to: targetId, ts: new Date().toISOString() });
    await saveState(state);
  }
  res.json({ ok: true });
});

app.post('/api/report/:id', auth, async (req, res) => {
  const targetId = Number(req.params.id);
  const reason = String((req.body && req.body.reason) || '').trim();
  const state = req.state;
  state.reports.push({
    id: state.reports.length + 1,
    by: req.uid,
    against: targetId,
    reason: reason || 'Reported by member',
    ts: new Date().toISOString()
  });
  await saveState(state);
  res.json({ ok: true });
});

// ---- Photos & Selfies ----
app.post('/api/photos', auth, async (req, res) => {
  const image = req.body && req.body.image;
  if (!image || typeof image !== 'string') return res.status(400).json({ error: 'Invalid photo.' });
  const state = req.state;
  if ((req.user.photos || []).length >= 6) {
    return res.status(400).json({ error: 'Maximum of 6 photos allowed.' });
  }
  const photoId = Date.now();
  state.photos.push({ id: photoId, uid: req.uid, name: req.user.name, dataUrl: image, ts: new Date().toISOString() });
  req.user.photos.push(photoId);
  await saveState(state);
  res.json({ ok: true, id: photoId });
});

app.delete('/api/photos/:id', auth, async (req, res) => {
  const photoId = Number(req.params.id);
  const state = req.state;
  req.user.photos = (req.user.photos || []).filter((id) => Number(id) !== photoId);
  state.photos = state.photos.filter((p) => !(Number(p.id) === photoId && Number(p.uid) === req.uid));
  await saveState(state);
  res.json({ ok: true });
});

app.get('/api/photo/:id', async (req, res) => {
  const photoId = Number(req.params.id);
  const state = await getState();
  const photo = state.photos.find((p) => Number(p.id) === photoId);
  if (!photo || !photo.dataUrl) return res.status(404).end();
  const match = photo.dataUrl.match(/^data:([^;]+);base64,(.+)$/);
  if (!match) return res.status(404).end();
  res.setHeader('Content-Type', match[1]);
  res.send(Buffer.from(match[2], 'base64'));
});

app.post('/api/verify-selfie', auth, async (req, res) => {
  const image = req.body && req.body.image;
  if (!image) return res.status(400).json({ error: 'Selfie image required.' });
  const state = req.state;
  state.selfies = state.selfies.filter((s) => s.uid !== req.uid);
  state.selfies.push({
    uid: req.uid,
    name: req.user.name,
    email: req.user.email,
    dataUrl: image,
    ts: new Date().toISOString()
  });
  await saveState(state);
  res.json({ ok: true });
});

// ---- Confessions & Proof of Connection ----
app.get('/api/confessions', auth, (req, res) => {
  const state = req.state;
  const list = [...(state.confessions || [])].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  res.json(list);
});

app.post('/api/confessions', auth, async (req, res) => {
  const { title, partnerName, story, metDate, proofNote } = req.body || {};
  if (!title || !story) {
    return res.status(400).json({ error: 'Headline and connection story are required.' });
  }
  const state = req.state;
  const entry = {
    id: Date.now(),
    userId: req.uid,
    authorName: req.user.name,
    partnerName: String(partnerName || '').trim(),
    title: String(title).trim(),
    story: String(story).trim(),
    metDate: String(metDate || '').trim(),
    proofNote: String(proofNote || '').trim(),
    createdAt: new Date().toISOString()
  };
  if (!state.confessions) state.confessions = [];
  state.confessions.unshift(entry);
  await saveState(state);
  broadcastEvent('confession', entry);
  res.status(201).json(entry);
});

// ---- Member Certificates ----
app.get('/api/certificates', auth, (req, res) => {
  const state = req.state;
  const certs = (state.certificates || []).filter(
    (c) =>
      Number(c.memberOneId) === Number(req.uid) ||
      Number(c.memberTwoId) === Number(req.uid) ||
      String(c.memberOne || '').toLowerCase() === req.user.name.toLowerCase() ||
      String(c.memberTwo || '').toLowerCase() === req.user.name.toLowerCase()
  );
  res.json(certs);
});

// ---- M-Pesa Payments (Safaricom Daraja STK Push + Callback + Query) ----
const PLAN_AMOUNTS = { plus: 999, premium: 2499 };

function normalizeMpesaPhone(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  const normalized = /^0[17]\d{8}$/.test(digits) ? '254' + digits.slice(1) : digits;
  return /^254[17]\d{8}$/.test(normalized) ? normalized : null;
}

function getMpesaConfig() {
  const env = process.env.MPESA_ENV === 'live' ? 'live' : 'sandbox';
  const baseUrl = env === 'live' ? 'https://api.safaricom.co.ke' : 'https://sandbox.safaricom.co.ke';
  const shortcode = process.env.MPESA_SHORTCODE || '174379';
  return {
    env,
    baseUrl,
    key: process.env.MPESA_KEY || '',
    secret: process.env.MPESA_SECRET || '',
    passkey: process.env.MPESA_PASSKEY || '',
    shortcode,
    partyB: process.env.MPESA_PARTYB || shortcode,
    txType: process.env.MPESA_TYPE || 'CustomerPayBillOnline',
    reference: (process.env.MPESA_REFERENCE || 'LoveBridge').slice(0, 12),
    siteBase: (process.env.BASE_URL || '').replace(/\/+$/, ''),
    callbackSecret: process.env.CALLBACK_SECRET || ''
  };
}

async function getDarajaToken(cfg) {
  const authHeader = Buffer.from(`${cfg.key}:${cfg.secret}`).toString('base64');
  const res = await fetch(`${cfg.baseUrl}/oauth/v1/generate?grant_type=client_credentials`, {
    headers: { Authorization: `Basic ${authHeader}` }
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.access_token) {
    throw new Error(data.errorMessage || 'Failed to authenticate with Safaricom Daraja.');
  }
  return data.access_token;
}

function darajaTimestampAndPassword(cfg) {
  const ts = new Date().toISOString().replace(/\D/g, '').slice(0, 14);
  const password = Buffer.from(`${cfg.shortcode}${cfg.passkey}${ts}`).toString('base64');
  return { ts, password };
}

function activatePlanForUser(state, payment, receipt) {
  if (payment.status === 'paid') return;
  payment.status = 'paid';
  if (receipt) payment.receipt = receipt;
  const user = state.users.find((u) => Number(u.id) === Number(payment.uid));
  if (user) {
    const days = payment.plan === 'premium' ? 90 : 30;
    const baseMs = Math.max(Date.now(), user.premium_until ? Date.parse(user.premium_until) : 0);
    user.premium_until = new Date(baseMs + days * 86400000).toISOString();
  }
}

app.post('/api/pay/mpesa', auth, async (req, res) => {
  const { plan, phone } = req.body || {};
  const amount = PLAN_AMOUNTS[plan];
  if (!amount) return res.status(400).json({ error: 'Unknown plan selected.' });
  const msisdn = normalizeMpesaPhone(phone);
  if (!msisdn) {
    return res.status(400).json({ error: 'Enter a valid Safaricom M-Pesa number (e.g. 07XXXXXXXX).' });
  }

  const cfg = getMpesaConfig();
  const inferredSiteBase =
    process.env.RENDER_EXTERNAL_URL ||
    (req.get('host') ? `${req.protocol}://${req.get('host')}` : '');
  const siteBase = (cfg.siteBase && !cfg.siteBase.includes('trycloudflare.com') && !cfg.siteBase.includes('lovebridge-international.onrender.com'))
    ? cfg.siteBase
    : (inferredSiteBase || cfg.siteBase);
  if (!cfg.key || !cfg.secret || !cfg.passkey) {
    return res.status(503).json({
      error: 'M-Pesa Daraja credentials (MPESA_KEY, MPESA_SECRET, MPESA_PASSKEY) are missing in .env.'
    });
  }
  if (!siteBase || !cfg.callbackSecret) {
    return res.status(503).json({
      error: 'BASE_URL and CALLBACK_SECRET must be set so Safaricom can send the STK prompt.'
    });
  }

  try {
    const token = await getDarajaToken(cfg);
    const { ts, password } = darajaTimestampAndPassword(cfg);
    const callbackUrl = `${siteBase.replace(/\/+$/, '')}/api/pay-callback/${cfg.callbackSecret}`;

    const stkRes = await fetch(`${cfg.baseUrl}/mpesa/stkpush/v1/processrequest`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        BusinessShortCode: cfg.shortcode,
        Password: password,
        Timestamp: ts,
        TransactionType: cfg.txType,
        Amount: amount,
        PartyA: msisdn,
        PartyB: cfg.partyB,
        PhoneNumber: msisdn,
        CallBackURL: callbackUrl,
        AccountReference: cfg.reference,
        TransactionDesc: plan === 'premium' ? 'Premium 3 months' : 'Plus 1 month'
      })
    });

    const stkData = await stkRes.json().catch(() => ({}));
    if (!stkRes.ok || stkData.ResponseCode !== '0' || !stkData.CheckoutRequestID) {
      return res.status(400).json({
        error: stkData.errorMessage || stkData.ResponseDescription || 'Safaricom rejected the STK push request.'
      });
    }

    const state = req.state;
    state.payments.push({
      checkout: stkData.CheckoutRequestID,
      uid: req.uid,
      email: req.user.email,
      plan,
      amount,
      phone: msisdn,
      status: 'pending',
      ts: new Date().toISOString()
    });
    await saveState(state);

    res.json({
      checkout: stkData.CheckoutRequestID,
      message: stkData.CustomerMessage || 'Check your phone and enter your M-Pesa PIN.'
    });
  } catch (err) {
    console.error('M-Pesa STK push error:', err);
    res.status(502).json({ error: err.message || 'Could not reach Safaricom M-Pesa.' });
  }
});

async function handleMpesaCallback(req, res) {
  const cfg = getMpesaConfig();
  if (!cfg.callbackSecret || req.params.secret !== cfg.callbackSecret) {
    return res.status(403).json({ ResultCode: 1, ResultDesc: 'Forbidden' });
  }

  const cb = req.body && req.body.Body && req.body.Body.stkCallback;
  if (!cb || !cb.CheckoutRequestID) {
    return res.json({ ResultCode: 0, ResultDesc: 'Accepted' });
  }

  try {
    const state = await getState();
    const payment = state.payments.find((p) => p.checkout === cb.CheckoutRequestID);
    if (payment) {
      if (Number(cb.ResultCode) === 0) {
        const items = (cb.CallbackMetadata && cb.CallbackMetadata.Item) || [];
        const receiptItem = items.find((i) => i.Name === 'MpesaReceiptNumber');
        activatePlanForUser(state, payment, receiptItem ? String(receiptItem.Value) : '');
      } else if (payment.status === 'pending') {
        payment.status = 'failed';
        payment.reason = cb.ResultDesc || 'Cancelled';
      }
      await saveState(state);
    }
  } catch (err) {
    console.error('M-Pesa callback error:', err);
  }
  res.json({ ResultCode: 0, ResultDesc: 'Accepted' });
}

app.post('/api/pay-callback/:secret', handleMpesaCallback);
app.post('/api/mpesa/callback/:secret', handleMpesaCallback);

app.get('/api/pay/status/:checkout', auth, async (req, res) => {
  const payment = req.state.payments.find((p) => p.checkout === req.params.checkout && p.uid === req.uid);
  if (!payment) return res.status(404).json({ error: 'Payment not found.' });

  if (payment.status === 'pending') {
    const ageMs = Date.now() - Date.parse(payment.ts);
    if (ageMs > 5 * 60 * 1000) {
      payment.status = 'expired';
      payment.reason = 'Payment request timed out.';
      await saveState(req.state);
    } else if (ageMs > 6000) {
      // Fallback: query Safaricom directly in case callback URL is unreachable locally
      const cfg = getMpesaConfig();
      if (cfg.key && cfg.secret && cfg.passkey) {
        try {
          const token = await getDarajaToken(cfg);
          const { ts, password } = darajaTimestampAndPassword(cfg);
          const qr = await fetch(`${cfg.baseUrl}/mpesa/stkpushquery/v1/query`, {
            method: 'POST',
            headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({
              BusinessShortCode: cfg.shortcode,
              Password: password,
              Timestamp: ts,
              CheckoutRequestID: payment.checkout
            })
          });
          const qd = await qr.json().catch(() => ({}));
          if (qd.ResultCode !== undefined) {
            if (Number(qd.ResultCode) === 0) {
              activatePlanForUser(req.state, payment, '');
            } else {
              payment.status = 'failed';
              payment.reason = qd.ResultDesc || 'Payment cancelled or failed';
            }
            await saveState(req.state);
          }
        } catch (_) {}
      }
    }
  }

  res.json({ status: payment.status, receipt: payment.receipt, reason: payment.reason, user: sanitizeUser(req.user) });
});

// ---- Admin Endpoints ----
app.get('/api/admin/stats', requireAdmin, async (req, res) => {
  const state = await getState();
  const paid = state.payments.filter((p) => p.status === 'paid');
  res.json({
    users: state.users.length,
    storage: getStorageMode(),
    paid: {
      c: paid.length,
      t: paid.reduce((sum, p) => sum + Number(p.amount || 0), 0)
    }
  });
});

app.get('/api/admin/members', requireAdmin, async (req, res) => {
  const state = await getState();
  const list = [...(state.users || [])]
    .filter((u) => !u.isSugarMummy)
    .reverse()
    .map((u) => ({
      id: u.id,
      name: u.name,
      age: u.age,
      gender: u.gender,
      seeking: u.seeking,
      country: u.country,
      city: u.city,
      bio: u.bio || '',
      email: u.email,
      phone: u.phone || '',
      whatsappPhone: u.whatsappPhone || normalizeWhatsAppPhone(u.phone || ''),
      verified: Boolean(u.verified),
      banned: Boolean(u.banned),
      premium: isPremium(u),
      premium_until: u.premium_until,
      online: isUserOnline(u),
      createdAt: u.createdAt
    }));
  res.json(list);
});

app.put('/api/admin/member/:uid', requireAdmin, async (req, res) => {
  const state = await getState();
  const user = state.users.find((u) => Number(u.id) === Number(req.params.uid));
  if (!user) return res.status(404).json({ error: 'Member not found.' });
  const b = req.body || {};
  if (b.name !== undefined) user.name = String(b.name).trim();
  if (b.city !== undefined) user.city = String(b.city).trim();
  if (b.country !== undefined) user.country = String(b.country).trim();
  if (b.bio !== undefined) user.bio = String(b.bio).trim().slice(0, 400);
  if (b.phone !== undefined) {
    user.phone = String(b.phone).trim();
    user.whatsappPhone = normalizeWhatsAppPhone(user.phone);
  }
  if (b.verified !== undefined) user.verified = Boolean(b.verified);
  await saveState(state);
  res.json({ ok: true });
});

app.post('/api/admin/member/:uid/grant', requireAdmin, async (req, res) => {
  const state = await getState();
  const user = state.users.find((u) => Number(u.id) === Number(req.params.uid));
  if (!user) return res.status(404).json({ error: 'Member not found.' });
  const days = Number((req.body && req.body.days) || 0);
  if (days <= 0) {
    user.premium_until = null;
  } else {
    const baseMs = Math.max(Date.now(), user.premium_until ? Date.parse(user.premium_until) : 0);
    user.premium_until = new Date(baseMs + days * 86400000).toISOString();
  }
  await saveState(state);
  res.json({ ok: true, premium: isPremium(user), premium_until: user.premium_until });
});

app.delete('/api/admin/member/:uid', requireAdmin, async (req, res) => {
  const state = await getState();
  const uid = Number(req.params.uid);
  state.users = state.users.filter((u) => Number(u.id) !== uid);
  state.likes = state.likes.filter((l) => l.from !== uid && l.to !== uid);
  state.messages = state.messages.filter((m) => m.fromu !== uid && m.tou !== uid);
  await saveState(state);
  res.json({ ok: true });
});

app.post('/api/admin/payment/:checkout/approve', requireAdmin, async (req, res) => {
  const state = await getState();
  const payment = (state.payments || []).find((p) => p.checkout === req.params.checkout);
  if (!payment) return res.status(404).json({ error: 'Payment not found.' });
  activatePlanForUser(state, payment, (req.body && req.body.receipt) || 'ADMIN-APPROVED');
  await saveState(state);
  res.json({ ok: true });
});

app.get('/api/admin/reports', requireAdmin, async (req, res) => {
  const state = await getState();
  res.json(state.reports || []);
});

app.get('/api/admin/payments', requireAdmin, async (req, res) => {
  const state = await getState();
  res.json([...(state.payments || [])].reverse());
});

app.get('/api/admin/selfies', requireAdmin, async (req, res) => {
  const state = await getState();
  res.json((state.selfies || []).map(({ uid, name, email, ts }) => ({ uid, name, email, ts })));
});

app.get('/api/admin/selfie/:uid', requireAdmin, async (req, res) => {
  const state = await getState();
  const selfie = (state.selfies || []).find((s) => Number(s.uid) === Number(req.params.uid));
  if (!selfie || !selfie.dataUrl) return res.status(404).end();
  const match = selfie.dataUrl.match(/^data:([^;]+);base64,(.+)$/);
  if (!match) return res.status(404).end();
  res.setHeader('Content-Type', match[1]);
  res.send(Buffer.from(match[2], 'base64'));
});

app.post('/api/admin/verify/:uid/:ok', requireAdmin, async (req, res) => {
  const state = await getState();
  const uid = Number(req.params.uid);
  const ok = req.params.ok === '1';
  const user = state.users.find((u) => Number(u.id) === uid);
  if (user) user.verified = ok;
  state.selfies = (state.selfies || []).filter((s) => Number(s.uid) !== uid);
  await saveState(state);
  sendEvent(uid, 'verified', { ok });
  res.json({ ok: true });
});

app.get('/api/admin/photos', requireAdmin, async (req, res) => {
  const state = await getState();
  res.json((state.photos || []).map(({ id, uid, name, ts }) => ({ id, uid, name, ts })).reverse());
});

app.post('/api/admin/photo/:id/delete', requireAdmin, async (req, res) => {
  const state = await getState();
  const pid = Number(req.params.id);
  state.photos = (state.photos || []).filter((p) => Number(p.id) !== pid);
  for (const u of state.users) {
    u.photos = (u.photos || []).filter((id) => Number(id) !== pid);
  }
  await saveState(state);
  res.json({ ok: true });
});

app.post('/api/admin/warn/:uid', requireAdmin, async (req, res) => {
  const state = await getState();
  const uid = Number(req.params.uid);
  if (!state.warnings) state.warnings = [];
  state.warnings.push({ uid, text: String((req.body && req.body.text) || ''), ts: new Date().toISOString() });
  await saveState(state);
  res.json({ ok: true });
});

app.post('/api/admin/ban/:uid', requireAdmin, async (req, res) => {
  const state = await getState();
  const user = state.users.find((u) => Number(u.id) === Number(req.params.uid));
  if (user) user.banned = true;
  await saveState(state);
  res.json({ ok: true });
});

app.get('/api/admin/chat/:a/:b', requireAdmin, async (req, res) => {
  const state = await getState();
  const a = Number(req.params.a);
  const b = Number(req.params.b);
  res.json(
    state.messages.filter((m) => (m.fromu === a && m.tou === b) || (m.fromu === b && m.tou === a))
  );
});

app.get('/api/admin/export', requireAdmin, async (req, res) => {
  const state = await getState();
  res.json(state);
});

// ---- Admin Connection Certificates API ----
app.get('/api/admin/connections', requireAdmin, async (req, res) => {
  const state = await getState();
  const usersById = new Map(state.users.map((u) => [u.id, u]));
  const likeSet = new Set(state.likes.map((l) => `${l.from}:${l.to}`));
  const matches = [];
  for (const l of state.likes) {
    if (l.from < l.to && likeSet.has(`${l.to}:${l.from}`)) {
      const u1 = usersById.get(l.from);
      const u2 = usersById.get(l.to);
      if (u1 && u2) {
        matches.push({
          memberOneId: u1.id,
          memberOneName: u1.name,
          memberTwoId: u2.id,
          memberTwoName: u2.name,
          matchedAt: l.ts
        });
      }
    }
  }
  res.json({
    members: state.users.filter((u) => !u.banned).map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      phone: u.phone || '',
      whatsappPhone: u.whatsappPhone || normalizeWhatsAppPhone(u.phone || ''),
      city: u.city,
      country: u.country,
      online: isUserOnline(u)
    })),
    matches,
    confessions: state.confessions || [],
    certificates: state.certificates || []
  });
});

app.post('/api/admin/certificates', requireAdmin, async (req, res) => {
  const { memberOne, memberTwo, memberOneId, memberTwoId, title, note, issuedDate } = req.body || {};
  if (!memberOne || !memberTwo) {
    return res.status(400).json({ error: 'Both partner names are required.' });
  }
  const state = await getState();
  if (!state.certificates) state.certificates = [];
  const seq = String(state.certificates.length + 1).padStart(3, '0');
  const code = `LBI-CERT-${new Date().getFullYear()}-${seq}`;
  const cert = {
    id: Date.now(),
    code,
    memberOne: String(memberOne).trim(),
    memberTwo: String(memberTwo).trim(),
    memberOneId: memberOneId ? Number(memberOneId) : null,
    memberTwoId: memberTwoId ? Number(memberTwoId) : null,
    title: String(title || 'Official Certificate of Connection').trim(),
    note: String(
      note ||
        'Awarded in recognition of a genuine, verified connection formed through LoveBridge International.'
    ).trim(),
    issuedDate: String(issuedDate || new Date().toISOString().slice(0, 10)),
    issuedAt: new Date().toISOString()
  };
  state.certificates.unshift(cert);
  await saveState(state);

  if (cert.memberOneId) sendEvent(cert.memberOneId, 'certificate', cert);
  if (cert.memberTwoId) sendEvent(cert.memberTwoId, 'certificate', cert);
  res.status(201).json(cert);
});

app.delete('/api/admin/certificates/:id', requireAdmin, async (req, res) => {
  const state = await getState();
  const id = Number(req.params.id);
  state.certificates = (state.certificates || []).filter((c) => Number(c.id) !== id);
  await saveState(state);
  res.json({ ok: true });
});

app.use('/api', (err, req, res, next) => {
  console.error('API error:', err);
  res.status(err.status || 500).json({ error: err.message || 'Server error' });
});

if (!process.env.VERCEL) {
  app.listen(PORT, () => console.log(`Running on port ${PORT}`));
}

module.exports = app;
