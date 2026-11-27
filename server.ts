import crypto from 'crypto';
import express from 'express';
import type { Request, Response } from 'express';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
import type {
  ClaimRecord,
  ClaimStatus,
  FeedbackCategory,
  FeedbackEntry,
  FeedbackSummary,
  ItemCategory,
  ItemStatus,
  ItemType,
  LostFoundItem,
  PortalStats,
} from './src/types/portal.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function resolveServerPort(): number {
  const portFlagIdx = process.argv.indexOf('--port');
  if (portFlagIdx !== -1 && process.argv[portFlagIdx + 1]) {
    const cliPort = Number(process.argv[portFlagIdx + 1]);
    if (Number.isInteger(cliPort) && cliPort > 0) return cliPort;
  }

  if (process.env.DEFAULT_APP_PORT) {
    const appPort = Number(process.env.DEFAULT_APP_PORT);
    if (Number.isInteger(appPort) && appPort > 0) return appPort;
  }

  if (
    process.env.NGINX_PORT &&
    process.env.PORT &&
    process.env.NGINX_PORT === process.env.PORT
  ) {
    return 3000;
  }

  const envPort = Number(process.env.PORT);
  return Number.isInteger(envPort) && envPort > 0 ? envPort : 3000;
}

const PORT = resolveServerPort();
let dataDir = path.resolve(__dirname, 'data');
let dbFile = path.resolve(dataDir, 'portal-db.json');
let uploadsDir = path.resolve(__dirname, 'uploads');

const ALLOWED_ITEM_TYPES: ReadonlySet<ItemType> = new Set(['lost', 'found']);
const ALLOWED_CATEGORIES: ReadonlySet<ItemCategory> = new Set([
  'Electronics',
  'Bags & Wallets',
  'Keys & IDs',
  'Accessories',
  'Documents',
  'Other',
]);
const ALLOWED_CLAIM_STATUSES: ReadonlySet<ClaimStatus> = new Set([
  'pending',
  'approved',
  'rejected',
  'returned',
]);
const ALLOWED_FEEDBACK_CATEGORIES: ReadonlyArray<FeedbackCategory> = [
  'Recovery Speed',
  'Ease of Use',
  'Claim Verification',
  'General Experience',
];

const MAX_IMAGE_BYTES = 4 * 1024 * 1024; // 4 MB

interface PortalDatabase {
  items: LostFoundItem[];
  claims: ClaimRecord[];
  feedback: FeedbackEntry[];
}

function ensureDirectories(): void {
  try {
    fs.mkdirSync(dataDir, { recursive: true });
    fs.mkdirSync(uploadsDir, { recursive: true });
  } catch {
    dataDir = path.resolve(os.tmpdir(), 'reclaimdesk-data');
    dbFile = path.resolve(dataDir, 'portal-db.json');
    uploadsDir = path.resolve(os.tmpdir(), 'reclaimdesk-uploads');
    fs.mkdirSync(dataDir, { recursive: true });
    fs.mkdirSync(uploadsDir, { recursive: true });
  }
}

function buildSeedDatabase(): PortalDatabase {
  const seedItems: LostFoundItem[] = [
    {
      id: 'item-101',
      referenceCode: 'LF-2041',
      type: 'found',
      title: 'Matte Black Over-Ear Wireless Headphones',
      category: 'Electronics',
      description:
        'Found resting near the second-floor quiet study tables by the east window. Matte black finish with soft leather ear cushions; no carrying case attached.',
      location: 'North Library, 2nd Floor Study Tables',
      dateOccurred: '2026-11-25',
      contactName: 'Hannah Patel',
      contactEmail: 'hannah.patel@reclaimdesk.org',
      imageUrl: '/src/assets/images/item_headphones_1795786867485.jpg',
      status: 'claim_pending',
      createdAt: '2026-11-25T14:20:00.000Z',
    },
    {
      id: 'item-102',
      referenceCode: 'LF-2042',
      type: 'found',
      title: 'Chestnut Brown Leather Bifold Wallet',
      category: 'Bags & Wallets',
      description:
        'Worn dark brown stitched leather bifold wallet turned in at the main reception desk. Contains transit pass and several loyalty cards; owner must confirm card initials.',
      location: 'Central Atrium Bench, Building A',
      dateOccurred: '2026-11-24',
      contactName: 'Marcus Reid',
      contactEmail: 'm.reid@reclaimdesk.org',
      imageUrl: '/src/assets/images/item_leather_wallet_1795786867710.jpg',
      status: 'open',
      createdAt: '2026-11-24T17:45:00.000Z',
    },
    {
      id: 'item-103',
      referenceCode: 'LF-2043',
      type: 'found',
      title: 'Car Key Fob & House Keys on Navy Lanyard',
      category: 'Keys & IDs',
      description:
        'Three silver house keys and a two-button black car key fob attached to a navy woven canvas lanyard with a brushed brass ring and clasp.',
      location: 'East Parking Garage, Level 3 Elevator Lobby',
      dateOccurred: '2026-11-23',
      contactName: 'Security Front Desk',
      contactEmail: 'desk@reclaimdesk.org',
      imageUrl: '/src/assets/images/item_keys_lanyard_1795786869493.jpg',
      status: 'open',
      createdAt: '2026-11-23T09:15:00.000Z',
    },
    {
      id: 'item-104',
      referenceCode: 'LF-2044',
      type: 'lost',
      title: 'Charcoal Roll-Top Canvas Commuter Backpack',
      category: 'Bags & Wallets',
      description:
        'Left beside the travertine seating near the glass walkway after the morning seminar. Contains a spiral notebook, USB-C charger, and an engraved stainless water bottle.',
      location: 'Science Pavilion, Ground Floor Walkway',
      dateOccurred: '2026-11-22',
      contactName: 'Daniel Okafor',
      contactEmail: 'daniel.okafor@example.org',
      imageUrl: '/src/assets/images/item_backpack_1795786869139.jpg',
      status: 'open',
      createdAt: '2026-11-22T12:10:00.000Z',
    },
    {
      id: 'item-105',
      referenceCode: 'LF-2045',
      type: 'found',
      title: 'Brushed Silver Smartwatch with Charcoal Band',
      category: 'Accessories',
      description:
        'Recovered from the locker room counter after evening hours. Brushed aluminum frame with dark slate silicone strap; screen locked and battery depleted.',
      location: 'Recreation Center, West Locker Area',
      dateOccurred: '2026-11-20',
      contactName: 'Claire Bennett',
      contactEmail: 'c.bennett@reclaimdesk.org',
      imageUrl: '/src/assets/images/item_smartwatch_1795786869775.jpg',
      status: 'resolved',
      createdAt: '2026-11-20T19:30:00.000Z',
    },
  ];

  const seedClaims: ClaimRecord[] = [
    {
      id: 'claim-301',
      itemId: 'item-101',
      itemTitle: 'Matte Black Over-Ear Wireless Headphones',
      itemReferenceCode: 'LF-2041',
      itemType: 'found',
      itemImageUrl: '/src/assets/images/item_headphones_1795786867485.jpg',
      claimantName: 'Arjun Mehta',
      claimantEmail: 'arjun.mehta@example.org',
      claimantPhone: '+1 (555) 234-8891',
      proofDetails:
        'Bluetooth device name appears as "Arjun-Studio-ANC" and there is a small scratch on the inner left hinge. I can pair my phone live at pickup.',
      status: 'pending',
      reviewerNote: 'Awaiting in-person Bluetooth pairing verification at North Library desk.',
      createdAt: '2026-11-26T08:15:00.000Z',
      updatedAt: '2026-11-26T08:15:00.000Z',
    },
    {
      id: 'claim-302',
      itemId: 'item-105',
      itemTitle: 'Brushed Silver Smartwatch with Charcoal Band',
      itemReferenceCode: 'LF-2045',
      itemType: 'found',
      itemImageUrl: '/src/assets/images/item_smartwatch_1795786869775.jpg',
      claimantName: 'Sofia Alvarez',
      claimantEmail: 'sofia.alvarez@example.org',
      claimantPhone: '+1 (555) 892-4410',
      proofDetails:
        'Provided original purchase receipt matching the serial number engraved on the back casing and unlocked watch face after charging.',
      status: 'returned',
      reviewerNote: 'Serial number matched receipt. Item handed over with signed confirmation.',
      createdAt: '2026-11-21T10:05:00.000Z',
      updatedAt: '2026-11-21T16:40:00.000Z',
    },
    {
      id: 'claim-303',
      itemId: 'item-102',
      itemTitle: 'Chestnut Brown Leather Bifold Wallet',
      itemReferenceCode: 'LF-2042',
      itemType: 'found',
      itemImageUrl: '/src/assets/images/item_leather_wallet_1795786867710.jpg',
      claimantName: 'Liam Kowalski',
      claimantEmail: 'l.kowalski@example.org',
      claimantPhone: '+1 (555) 601-3372',
      proofDetails:
        'Thought it might be my wallet lost on Tuesday, has a green metro card inside.',
      status: 'rejected',
      reviewerNote: 'Card color and initials did not match the recovered wallet.',
      createdAt: '2026-11-25T11:20:00.000Z',
      updatedAt: '2026-11-25T15:00:00.000Z',
    },
  ];

  const seedFeedback: FeedbackEntry[] = [
    {
      id: 'fb-501',
      authorName: 'Sofia Alvarez',
      authorRole: 'Graduate Researcher',
      rating: 5,
      category: 'Recovery Speed',
      comment:
        'Found my smartwatch listed within a few hours of losing it. Uploading my serial verification note made pickup completely smooth at the front desk.',
      itemReference: 'LF-2045',
      helpfulCount: 9,
      createdAt: '2026-11-22T09:30:00.000Z',
    },
    {
      id: 'fb-502',
      authorName: 'Marcus Reid',
      authorRole: 'Facilities Coordinator',
      rating: 5,
      category: 'Ease of Use',
      comment:
        'Posting found items with clear photos takes less than a minute. Having every claim logged with proof notes keeps handoffs organized and fair.',
      itemReference: 'LF-2042',
      helpfulCount: 6,
      createdAt: '2026-11-24T18:10:00.000Z',
    },
    {
      id: 'fb-503',
      authorName: 'Arjun Mehta',
      authorRole: 'Product Designer',
      rating: 4,
      category: 'Claim Verification',
      comment:
        'Search filters helped me spot my headphones immediately. Adding an SMS pickup alert alongside email confirmation would make the claim step even better.',
      itemReference: 'LF-2041',
      helpfulCount: 4,
      createdAt: '2026-11-26T10:05:00.000Z',
    },
    {
      id: 'fb-504',
      authorName: 'Priya Nair',
      authorRole: 'Operations Analyst',
      rating: 5,
      category: 'General Experience',
      comment:
        'Clean layout and high-resolution photos make it easy to distinguish similar bags and keys without needing to call three different campus offices.',
      itemReference: '',
      helpfulCount: 7,
      createdAt: '2026-11-23T14:45:00.000Z',
    },
    {
      id: 'fb-505',
      authorName: 'Devon Brooks',
      authorRole: 'Evening Student',
      rating: 4,
      category: 'Ease of Use',
      comment:
        'Very straightforward to submit a lost report from my laptop. The reference codes make it easy to follow up with security staff.',
      itemReference: '',
      helpfulCount: 3,
      createdAt: '2026-11-21T20:15:00.000Z',
    },
  ];

  return {
    items: seedItems,
    claims: seedClaims,
    feedback: seedFeedback,
  };
}

function loadDatabase(): PortalDatabase {
  ensureDirectories();
  if (!fs.existsSync(dbFile)) {
    const initial = buildSeedDatabase();
    saveDatabase(initial);
    return initial;
  }
  try {
    const raw = fs.readFileSync(dbFile, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<PortalDatabase>;
    return {
      items: Array.isArray(parsed.items) ? parsed.items : [],
      claims: Array.isArray(parsed.claims) ? parsed.claims : [],
      feedback: Array.isArray(parsed.feedback) ? parsed.feedback : [],
    };
  } catch {
    const fallback = buildSeedDatabase();
    saveDatabase(fallback);
    return fallback;
  }
}

function saveDatabase(db: PortalDatabase): void {
  ensureDirectories();
  const tempFile = `${dbFile}.${crypto.randomUUID()}.tmp`;
  fs.writeFileSync(tempFile, JSON.stringify(db, null, 2), 'utf-8');
  fs.renameSync(tempFile, dbFile);
}

function sanitizeText(value: unknown, maxLength: number): string {
  if (typeof value !== 'string') {
    return '';
  }
  return value.trim().replace(/\s+/g, ' ').slice(0, maxLength);
}

function sanitizeMultilineText(value: unknown, maxLength: number): string {
  if (typeof value !== 'string') {
    return '';
  }
  return value.trim().slice(0, maxLength);
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
}

function detectImageSignature(buffer: Buffer): 'jpg' | 'png' | 'webp' | null {
  if (buffer.length < 12) return null;
  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'jpg';
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return 'png';
  }
  // WebP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'webp';
  }
  return null;
}

function persistUploadedImage(dataUrl: string): { url?: string; error?: string } {
  const match = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(
    dataUrl.trim()
  );
  if (!match) {
    return { error: 'Image must be a valid JPEG, PNG, or WebP file.' };
  }

  const base64Payload = match[2];
  const buffer = Buffer.from(base64Payload, 'base64');

  if (buffer.length === 0 || buffer.length > MAX_IMAGE_BYTES) {
    return { error: 'Uploaded image must be smaller than 4 MB.' };
  }

  const detectedExt = detectImageSignature(buffer);
  if (!detectedExt) {
    return { error: 'File contents do not match a valid JPEG, PNG, or WebP image.' };
  }

  ensureDirectories();
  const safeFileName = `${crypto.randomUUID()}.${detectedExt}`;
  const targetPath = path.resolve(uploadsDir, safeFileName);
  if (!targetPath.startsWith(uploadsDir + path.sep)) {
    return { error: 'Invalid upload destination.' };
  }

  fs.writeFileSync(targetPath, buffer);
  return { url: `/uploads/${safeFileName}` };
}

function computeFeedbackSummary(entries: FeedbackEntry[]): FeedbackSummary {
  const totalFeedback = entries.length;
  const ratingSum = entries.reduce((sum, entry) => sum + entry.rating, 0);
  const averageRating = totalFeedback > 0 ? Number((ratingSum / totalFeedback).toFixed(2)) : 0;
  const positiveCount = entries.filter((entry) => entry.rating >= 4).length;
  const positivePercentage =
    totalFeedback > 0 ? Math.round((positiveCount / totalFeedback) * 100) : 0;
  const helpfulTotal = entries.reduce((sum, entry) => sum + entry.helpfulCount, 0);

  const distribution = [5, 4, 3, 2, 1].map((star) => {
    const count = entries.filter((entry) => entry.rating === star).length;
    const percentage = totalFeedback > 0 ? Math.round((count / totalFeedback) * 100) : 0;
    return { star, count, percentage };
  });

  const byCategory = ALLOWED_FEEDBACK_CATEGORIES.map((category) => {
    const matching = entries.filter((entry) => entry.category === category);
    const catAvg =
      matching.length > 0
        ? Number(
            (matching.reduce((acc, cur) => acc + cur.rating, 0) / matching.length).toFixed(2)
          )
        : 0;
    return {
      category,
      averageRating: catAvg,
      count: matching.length,
    };
  });

  return {
    totalFeedback,
    averageRating,
    positivePercentage,
    helpfulTotal,
    distribution,
    byCategory,
  };
}

function computePortalStats(db: PortalDatabase): PortalStats {
  const feedbackSummary = computeFeedbackSummary(db.feedback);
  return {
    totalItems: db.items.length,
    lostItems: db.items.filter((i) => i.type === 'lost').length,
    foundItems: db.items.filter((i) => i.type === 'found').length,
    resolvedItems: db.items.filter((i) => i.status === 'resolved').length,
    pendingClaims: db.claims.filter((c) => c.status === 'pending').length,
    totalClaims: db.claims.length,
    averageRating: feedbackSummary.averageRating,
    totalFeedback: feedbackSummary.totalFeedback,
  };
}

async function startServer(): Promise<void> {
  ensureDirectories();
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '7mb' }));

  app.get('/healthz', (_req: Request, res: Response) => {
    res.status(200).json({ ok: true });
  });

  // Serve validated uploaded images safely
  app.get('/uploads/:filename', (req: Request, res: Response) => {
    const rawName = String(req.params.filename || '');
    if (!/^[a-f0-9-]{36}\.(jpg|png|webp)$/.test(rawName)) {
      res.status(400).json({ error: 'Invalid image filename.' });
      return;
    }

    const resolved = path.resolve(uploadsDir, rawName);
    if (!resolved.startsWith(uploadsDir + path.sep) || !fs.existsSync(resolved)) {
      res.status(404).json({ error: 'Image not found.' });
      return;
    }

    const ext = path.extname(rawName);
    const mime =
      ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg';
    res.setHeader('Content-Type', mime);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.sendFile(resolved);
  });

  // Portal stats
  app.get('/api/stats', (_req: Request, res: Response) => {
    const db = loadDatabase();
    res.json(computePortalStats(db));
  });

  // List & search lost/found items
  app.get('/api/items', (req: Request, res: Response) => {
    const db = loadDatabase();
    const search = sanitizeText(req.query.search, 120).toLowerCase();
    const typeFilter = sanitizeText(req.query.type, 20).toLowerCase();
    const categoryFilter = sanitizeText(req.query.category, 40);
    const statusFilter = sanitizeText(req.query.status, 30).toLowerCase();
    const sort = sanitizeText(req.query.sort, 20).toLowerCase();

    const claimCountMap = new Map<string, number>();
    for (const claim of db.claims) {
      claimCountMap.set(claim.itemId, (claimCountMap.get(claim.itemId) || 0) + 1);
    }

    let items = db.items.map((item) => ({
      ...item,
      claimCount: claimCountMap.get(item.id) || 0,
    }));

    if (typeFilter === 'lost' || typeFilter === 'found') {
      items = items.filter((item) => item.type === typeFilter);
    }

    if (categoryFilter && categoryFilter !== 'All') {
      items = items.filter((item) => item.category === categoryFilter);
    }

    if (
      statusFilter === 'open' ||
      statusFilter === 'claim_pending' ||
      statusFilter === 'resolved'
    ) {
      items = items.filter((item) => item.status === statusFilter);
    }

    if (search) {
      items = items.filter(
        (item) =>
          item.title.toLowerCase().includes(search) ||
          item.description.toLowerCase().includes(search) ||
          item.location.toLowerCase().includes(search) ||
          item.category.toLowerCase().includes(search) ||
          item.referenceCode.toLowerCase().includes(search)
      );
    }

    items.sort((a, b) => {
      const diff = new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      return sort === 'oldest' ? -diff : diff;
    });

    res.json({ items, stats: computePortalStats(db) });
  });

  // Create new lost or found item (with optional image upload)
  app.post('/api/items', (req: Request, res: Response) => {
    const body = req.body as Record<string, unknown>;
    const type = sanitizeText(body.type, 10).toLowerCase() as ItemType;
    const title = sanitizeText(body.title, 120);
    const category = sanitizeText(body.category, 40) as ItemCategory;
    const description = sanitizeMultilineText(body.description, 1000);
    const location = sanitizeText(body.location, 140);
    const dateOccurred = sanitizeText(body.dateOccurred, 20);
    const contactName = sanitizeText(body.contactName, 80);
    const contactEmail = sanitizeText(body.contactEmail, 120);
    const imageDataUrl = typeof body.imageDataUrl === 'string' ? body.imageDataUrl : '';

    if (!ALLOWED_ITEM_TYPES.has(type)) {
      res.status(400).json({ error: 'Item type must be either "lost" or "found".' });
      return;
    }
    if (title.length < 3) {
      res.status(400).json({ error: 'Please provide an item title (at least 3 characters).' });
      return;
    }
    if (!ALLOWED_CATEGORIES.has(category)) {
      res.status(400).json({ error: 'Please select a valid category.' });
      return;
    }
    if (description.length < 10) {
      res
        .status(400)
        .json({ error: 'Please provide a brief description (at least 10 characters).' });
      return;
    }
    if (location.length < 2) {
      res.status(400).json({ error: 'Please specify where the item was lost or found.' });
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateOccurred)) {
      res.status(400).json({ error: 'Please provide a valid date (YYYY-MM-DD).' });
      return;
    }
    if (contactName.length < 2 || !isValidEmail(contactEmail)) {
      res.status(400).json({ error: 'Please enter a valid contact name and email address.' });
      return;
    }

    let storedImageUrl: string | null = null;
    if (imageDataUrl.trim().length > 0) {
      const uploadResult = persistUploadedImage(imageDataUrl);
      if (uploadResult.error) {
        res.status(400).json({ error: uploadResult.error });
        return;
      }
      storedImageUrl = uploadResult.url || null;
    }

    const db = loadDatabase();
    const nextCodeNum = 2041 + db.items.length + Math.floor(Math.random() * 5 + 1);
    const newItem: LostFoundItem = {
      id: `item-${crypto.randomUUID().slice(0, 8)}`,
      referenceCode: `LF-${nextCodeNum}`,
      type,
      title,
      category,
      description,
      location,
      dateOccurred,
      contactName,
      contactEmail,
      imageUrl: storedImageUrl,
      status: 'open',
      createdAt: new Date().toISOString(),
    };

    db.items.unshift(newItem);
    saveDatabase(db);
    res.status(201).json({ item: { ...newItem, claimCount: 0 }, stats: computePortalStats(db) });
  });

  // List claims
  app.get('/api/claims', (req: Request, res: Response) => {
    const db = loadDatabase();
    const statusFilter = sanitizeText(req.query.status, 20).toLowerCase();
    const search = sanitizeText(req.query.search, 120).toLowerCase();

    let claims = [...db.claims];

    if (ALLOWED_CLAIM_STATUSES.has(statusFilter as ClaimStatus)) {
      claims = claims.filter((c) => c.status === statusFilter);
    }

    if (search) {
      claims = claims.filter(
        (c) =>
          c.itemTitle.toLowerCase().includes(search) ||
          c.itemReferenceCode.toLowerCase().includes(search) ||
          c.claimantName.toLowerCase().includes(search) ||
          c.claimantEmail.toLowerCase().includes(search) ||
          c.proofDetails.toLowerCase().includes(search)
      );
    }

    claims.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

    res.json({ claims, stats: computePortalStats(db) });
  });

  // Submit a claim for an item
  app.post('/api/claims', (req: Request, res: Response) => {
    const body = req.body as Record<string, unknown>;
    const itemId = sanitizeText(body.itemId, 64);
    const claimantName = sanitizeText(body.claimantName, 80);
    const claimantEmail = sanitizeText(body.claimantEmail, 120);
    const claimantPhone = sanitizeText(body.claimantPhone, 40);
    const proofDetails = sanitizeMultilineText(body.proofDetails, 1000);

    if (!itemId) {
      res.status(400).json({ error: 'Item reference is required.' });
      return;
    }
    if (claimantName.length < 2 || !isValidEmail(claimantEmail)) {
      res.status(400).json({ error: 'Please provide your full name and a valid email address.' });
      return;
    }
    if (proofDetails.length < 10) {
      res.status(400).json({
        error: 'Please provide identifying details or proof of ownership (at least 10 characters).',
      });
      return;
    }

    const db = loadDatabase();
    const targetItem = db.items.find((item) => item.id === itemId);
    if (!targetItem) {
      res.status(404).json({ error: 'The selected item could not be found.' });
      return;
    }
    if (targetItem.status === 'resolved') {
      res.status(400).json({ error: 'This item has already been resolved and returned.' });
      return;
    }

    const now = new Date().toISOString();
    const newClaim: ClaimRecord = {
      id: `claim-${crypto.randomUUID().slice(0, 8)}`,
      itemId: targetItem.id,
      itemTitle: targetItem.title,
      itemReferenceCode: targetItem.referenceCode,
      itemType: targetItem.type,
      itemImageUrl: targetItem.imageUrl,
      claimantName,
      claimantEmail,
      claimantPhone: claimantPhone || 'Not provided',
      proofDetails,
      status: 'pending',
      reviewerNote: 'Submitted for ownership verification.',
      createdAt: now,
      updatedAt: now,
    };

    db.claims.unshift(newClaim);
    targetItem.status = 'claim_pending';
    saveDatabase(db);

    res.status(201).json({ claim: newClaim, stats: computePortalStats(db) });
  });

  // Manage claim status (approve, reject, mark returned)
  app.patch('/api/claims/:id', (req: Request, res: Response) => {
    const claimId = sanitizeText(req.params.id, 64);
    const body = req.body as Record<string, unknown>;
    const nextStatus = sanitizeText(body.status, 20).toLowerCase() as ClaimStatus;
    const reviewerNote = sanitizeMultilineText(body.reviewerNote, 400);

    if (!ALLOWED_CLAIM_STATUSES.has(nextStatus)) {
      res.status(400).json({ error: 'Invalid claim status.' });
      return;
    }

    const db = loadDatabase();
    const claim = db.claims.find((c) => c.id === claimId);
    if (!claim) {
      res.status(404).json({ error: 'Claim record not found.' });
      return;
    }

    claim.status = nextStatus;
    if (reviewerNote) {
      claim.reviewerNote = reviewerNote;
    } else if (nextStatus === 'approved') {
      claim.reviewerNote = 'Ownership proof verified. Ready for scheduled handoff.';
    } else if (nextStatus === 'returned') {
      claim.reviewerNote = 'Item successfully returned to verified claimant.';
    } else if (nextStatus === 'rejected') {
      claim.reviewerNote = 'Verification details did not match item records.';
    }
    claim.updatedAt = new Date().toISOString();

    // Synchronize parent item status
    const parentItem = db.items.find((i) => i.id === claim.itemId);
    if (parentItem) {
      const siblingClaims = db.claims.filter((c) => c.itemId === parentItem.id);
      if (siblingClaims.some((c) => c.status === 'returned' || c.status === 'approved')) {
        parentItem.status = 'resolved';
      } else if (siblingClaims.some((c) => c.status === 'pending')) {
        parentItem.status = 'claim_pending';
      } else {
        parentItem.status = 'open';
      }
    }

    saveDatabase(db);
    res.json({ claim, stats: computePortalStats(db) });
  });

  // Get feedback entries and computed summaries
  app.get('/api/feedback', (req: Request, res: Response) => {
    const db = loadDatabase();
    const summary = computeFeedbackSummary(db.feedback);

    const ratingFilter = Number(req.query.rating || 0);
    const categoryFilter = sanitizeText(req.query.category, 40);
    const search = sanitizeText(req.query.search, 120).toLowerCase();

    let entries = [...db.feedback];

    if (ratingFilter >= 1 && ratingFilter <= 5) {
      entries = entries.filter((entry) => entry.rating === ratingFilter);
    }

    if (categoryFilter && categoryFilter !== 'All') {
      entries = entries.filter((entry) => entry.category === categoryFilter);
    }

    if (search) {
      entries = entries.filter(
        (entry) =>
          entry.authorName.toLowerCase().includes(search) ||
          entry.comment.toLowerCase().includes(search) ||
          entry.category.toLowerCase().includes(search) ||
          entry.itemReference.toLowerCase().includes(search)
      );
    }

    entries.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

    res.json({ entries, summary, stats: computePortalStats(db) });
  });

  // Submit new user feedback & rating
  app.post('/api/feedback', (req: Request, res: Response) => {
    const body = req.body as Record<string, unknown>;
    const authorName = sanitizeText(body.authorName, 80);
    const authorRole = sanitizeText(body.authorRole, 60) || 'Community Member';
    const rating = Number(body.rating);
    const category = sanitizeText(body.category, 40) as FeedbackCategory;
    const comment = sanitizeMultilineText(body.comment, 800);
    const itemReference = sanitizeText(body.itemReference, 20).toUpperCase();

    if (authorName.length < 2) {
      res.status(400).json({ error: 'Please enter your name.' });
      return;
    }
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      res.status(400).json({ error: 'Rating must be an integer between 1 and 5.' });
      return;
    }
    if (!ALLOWED_FEEDBACK_CATEGORIES.includes(category)) {
      res.status(400).json({ error: 'Please select a valid feedback category.' });
      return;
    }
    if (comment.length < 8) {
      res.status(400).json({ error: 'Please write a short comment (at least 8 characters).' });
      return;
    }

    const db = loadDatabase();
    const entry: FeedbackEntry = {
      id: `fb-${crypto.randomUUID().slice(0, 8)}`,
      authorName,
      authorRole,
      rating,
      category,
      comment,
      itemReference,
      helpfulCount: 0,
      createdAt: new Date().toISOString(),
    };

    db.feedback.unshift(entry);
    saveDatabase(db);

    res.status(201).json({
      entry,
      summary: computeFeedbackSummary(db.feedback),
      stats: computePortalStats(db),
    });
  });

  // Mark a feedback comment helpful
  app.post('/api/feedback/:id/helpful', (req: Request, res: Response) => {
    const feedbackId = sanitizeText(req.params.id, 64);
    const db = loadDatabase();
    const entry = db.feedback.find((f) => f.id === feedbackId);
    if (!entry) {
      res.status(404).json({ error: 'Feedback entry not found.' });
      return;
    }
    entry.helpfulCount += 1;
    saveDatabase(db);

    res.json({
      entry,
      summary: computeFeedbackSummary(db.feedback),
    });
  });

  // Mount Vite middleware in development or serve production build
  const distDir = path.resolve(__dirname, 'dist');
  const hasProdBuild = fs.existsSync(path.resolve(distDir, 'index.html'));
  const isProd =
    process.env.NODE_ENV === 'production' ||
    (process.env.NODE_ENV !== 'development' && hasProdBuild);

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ReclaimDesk server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
