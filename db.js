const fs = require('fs');
const path = require('path');
const dns = require('dns');
const mongoose = require('mongoose');

const DATA_DIR = path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');
const LEGACY_USERS_FILE = path.join(DATA_DIR, 'users.json');

let storageMode = 'initializing';
let mongoConnected = false;
let connectPromise = null;

// Mongoose schema for unified app state fallback/persistence when MongoDB is reachable
const StoreDocSchema = new mongoose.Schema(
  {
    _id: { type: String, required: true },
    data: { type: mongoose.Schema.Types.Mixed, required: true }
  },
  { timestamps: true }
);
const StoreDoc = mongoose.models.StoreDoc || mongoose.model('StoreDoc', StoreDocSchema);

const DEMO_PROFILES = [
  { id: 'demo_1', name: 'Amina', age: 27, gender: 'Woman', country: 'Kenya', city: 'Nairobi', color: '#3b1823', interests: ['Travel', 'Music', 'Cooking'], verified: true, bio: 'Architecture lover seeking genuine conversation and weekend getaways.', isDemo: true },
  { id: 'demo_2', name: 'Kwame', age: 31, gender: 'Man', country: 'Ghana', city: 'Accra', color: '#242029', interests: ['Football', 'Faith', 'Business'], verified: true, bio: 'Entrepreneur who enjoys jazz nights and honest connections.', isDemo: true },
  { id: 'demo_3', name: 'Zawadi', age: 24, gender: 'Woman', country: 'Kenya', city: 'Kisumu', color: '#5c2434', interests: ['Dancing', 'Movies'], verified: false, bio: 'Warm-hearted creative looking for someone intentional.', isDemo: true },
  { id: 'demo_4', name: 'Chidi', age: 29, gender: 'Man', country: 'Nigeria', city: 'Lagos', color: '#1e2832', interests: ['Tech', 'Gym', 'Travel'], verified: true, bio: 'Product designer building things across Africa.', isDemo: true },
  { id: 'demo_5', name: 'Naledi', age: 26, gender: 'Woman', country: 'Uganda', city: 'Kampala', color: '#4c342b', interests: ['Art', 'Hiking', 'Reading'], verified: true, bio: 'Gallery curator with a soft spot for espresso and sunsets.', isDemo: true },
  { id: 'demo_6', name: 'Otieno', age: 33, gender: 'Man', country: 'Kenya', city: 'Homa Bay', color: '#222826', interests: ['Fishing', 'Family', 'Music'], verified: false, bio: 'Calm, family-oriented, and ready for something lasting.', isDemo: true }
];

const INITIAL_SUGAR_MUMMIES = [
  {
    id: 9001,
    name: 'Beatrice W.',
    age: 44,
    gender: 'Woman',
    seeking: 'Man',
    country: 'Kenya',
    city: 'Karen, Nairobi',
    verified: true,
    vipTier: 'Platinum Patron',
    interests: ['Fine Dining', 'Safari Travel', 'Mentorship', 'Wine'],
    bio: 'Established businesswoman in Nairobi looking for a respectful, ambitious companion for travel, fine dining, and generous support.',
    online: true,
    isSugarMummy: true,
    allowanceNote: 'Travel & lifestyle support'
  },
  {
    id: 9002,
    name: 'Lady Victoria M.',
    age: 48,
    gender: 'Woman',
    seeking: 'Man',
    country: 'Kenya',
    city: 'Nyali, Mombasa',
    verified: true,
    vipTier: 'Executive VIP',
    interests: ['Yachting', 'Real Estate', 'Wellness', 'Art'],
    bio: 'Coastal real estate investor seeking calm, loyal company for beachfront weekends and long-term mutual pampering.',
    online: true,
    isSugarMummy: true,
    allowanceNote: 'Monthly allowance & coastal getaways'
  },
  {
    id: 9003,
    name: 'Dr. Evelyn A.',
    age: 41,
    gender: 'Woman',
    seeking: 'Man',
    country: 'Ghana',
    city: 'East Legon, Accra',
    verified: true,
    vipTier: 'Diamond VIP',
    interests: ['International Travel', 'Fashion', 'Business'],
    bio: 'Medical director splitting time between Accra and Nairobi. Looking for an attentive younger partner who values discretion.',
    online: false,
    isSugarMummy: true,
    allowanceNote: 'Business & lifestyle backing'
  },
  {
    id: 9004,
    name: 'Sophia K.',
    age: 46,
    gender: 'Woman',
    seeking: 'Man',
    country: 'Uganda',
    city: 'Kololo, Kampala',
    verified: true,
    vipTier: 'Gold Patron',
    interests: ['Golf', 'Luxury Hotels', 'Music'],
    bio: 'Hospitality founder seeking genuine warmth, good conversation, and stylish evenings out.',
    online: true,
    isSugarMummy: true,
    allowanceNote: 'Weekly dates & gifts'
  }
];

function createDefaultState() {
  const users = [];
  let nextId = 100;

  if (fs.existsSync(LEGACY_USERS_FILE)) {
    try {
      const legacy = JSON.parse(fs.readFileSync(LEGACY_USERS_FILE, 'utf8'));
      if (Array.isArray(legacy)) {
        for (const u of legacy) {
          users.push({
            id: nextId++,
            name: u.name || 'Member',
            age: Number(u.age) || 25,
            gender: u.gender || 'Woman',
            seeking: u.seeking || 'Man',
            country: u.country || 'Kenya',
            city: u.city || '',
            email: (u.email || '').toLowerCase(),
            passwordHash: u.passwordHash || '',
            bio: u.bio || '',
            interests: Array.isArray(u.interests) ? u.interests : [],
            height: u.height || '',
            religion: u.religion || '',
            goal: u.goal || 'Long-term relationship',
            languages: Array.isArray(u.languages) ? u.languages : ['English'],
            photos: [],
            verified: Boolean(u.verified),
            email_ok: true,
            premium_until: null,
            boost_until: null,
            ref_code: 'LBI' + (nextId - 1),
            online: false,
            lastSeenAt: u.lastSeenAt || new Date().toISOString(),
            createdAt: u.createdAt || new Date().toISOString()
          });
        }
      }
    } catch (_) {
      // Ignore malformed legacy seed
    }
  }

  // Ensure Sugar Mummy profiles also exist as selectable user records for likes/messages
  for (const sm of INITIAL_SUGAR_MUMMIES) {
    users.push({
      id: sm.id,
      name: sm.name,
      age: sm.age,
      gender: sm.gender,
      seeking: sm.seeking,
      country: sm.country,
      city: sm.city,
      email: `vip${sm.id}@lovebridge.local`,
      passwordHash: '',
      bio: sm.bio,
      interests: sm.interests,
      height: '',
      religion: '',
      goal: sm.allowanceNote,
      languages: ['English'],
      photos: [],
      verified: sm.verified,
      email_ok: true,
      premium_until: new Date(Date.now() + 365 * 86400000).toISOString(),
      boost_until: null,
      ref_code: 'VIP' + sm.id,
      online: sm.online,
      isSugarMummy: true,
      vipTier: sm.vipTier,
      allowanceNote: sm.allowanceNote,
      lastSeenAt: new Date().toISOString(),
      createdAt: new Date().toISOString()
    });
  }

  return {
    nextId,
    users,
    likes: [],
    messages: [],
    blocks: [],
    reports: [],
    payments: [],
    photos: [],
    selfies: [],
    warnings: [],
    confessions: [
      {
        id: 1,
        userId: 100,
        authorName: 'Amina & Brian',
        partnerName: 'Brian K.',
        title: 'Met in Nairobi, now celebrating 6 months',
        story: 'We matched right here on LoveBridge International, met for coffee in Westlands, and verified our connection with a certificate.',
        metDate: '2026-06-14',
        proofNote: 'Verified couple certificate issued by LoveBridge International.',
        createdAt: new Date(Date.now() - 86400000 * 5).toISOString()
      }
    ],
    certificates: [
      {
        id: 1,
        code: 'LBI-CERT-2026-001',
        memberOne: 'Amina N.',
        memberTwo: 'Brian K.',
        title: 'Official Certificate of Connection',
        note: 'Awarded in recognition of a verified, genuine connection formed on LoveBridge International.',
        issuedDate: '2026-11-20',
        issuedAt: new Date(Date.now() - 86400000 * 4).toISOString()
      }
    ]
  };
}

function readLocalState() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    const initial = createDefaultState();
    fs.writeFileSync(DB_FILE, JSON.stringify(initial, null, 2));
    return initial;
  }
  return JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
}

function writeLocalState(state) {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(DB_FILE, JSON.stringify(state, null, 2));
}

async function initDB() {
  if (storageMode === 'mongodb' && mongoose.connection.readyState === 1) {
    return storageMode;
  }
  if (storageMode === 'local') {
    return storageMode;
  }
  if (!connectPromise) {
    connectPromise = (async () => {
      const mongoUri = process.env.MONGODB_URI || process.env.MONGO_URI;
      if (mongoUri) {
        try {
          // Work around local Windows/router DNS resolvers that refuse MongoDB SRV queries
          if (mongoUri.startsWith('mongodb+srv://')) {
            try { dns.setServers(['8.8.8.8', '1.1.1.1']); } catch (_) {}
          }
          await mongoose.connect(mongoUri, {
            dbName: process.env.MONGODB_DB || undefined,
            bufferCommands: false,
            serverSelectionTimeoutMS: 3000,
            maxPoolSize: 10
          });
          mongoConnected = true;
          storageMode = 'mongodb';
          const existing = await StoreDoc.findById('main').lean();
          if (!existing) {
            const seed = readLocalState();
            await StoreDoc.create({ _id: 'main', data: seed });
          }
          return storageMode;
        } catch (err) {
          console.warn('MongoDB unavailable, using local JSON store fallback:', err.message);
        }
      }
      readLocalState();
      storageMode = 'local';
      return storageMode;
    })();
  }
  return connectPromise;
}

async function getState() {
  await initDB();
  if (mongoConnected && mongoose.connection.readyState === 1) {
    try {
      const doc = await StoreDoc.findById('main').lean();
      if (doc && doc.data) return doc.data;
      const seed = readLocalState();
      await StoreDoc.findByIdAndUpdate('main', { data: seed }, { upsert: true });
      return seed;
    } catch (err) {
      console.warn('MongoDB read failed, using local fallback:', err.message);
    }
  }
  return readLocalState();
}

async function saveState(state) {
  await initDB();
  writeLocalState(state);
  if (mongoConnected && mongoose.connection.readyState === 1) {
    try {
      await StoreDoc.findByIdAndUpdate('main', { data: state }, { upsert: true });
    } catch (err) {
      console.warn('MongoDB write failed, kept local state:', err.message);
    }
  }
}

function getStorageMode() {
  return storageMode;
}

module.exports = {
  initDB,
  getState,
  saveState,
  getStorageMode,
  DEMO_PROFILES
};
