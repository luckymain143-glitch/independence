import crypto from 'crypto';
import express, { type NextFunction, type Request, type Response } from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import nodemailer from 'nodemailer';
import { z, ZodError } from 'zod';
import {
  ApplicationStatusSchema,
  checkSupabaseHealth,
  cleanupVerifiedPendingUploadsPg,
  createSignedDocumentUploadPg,
  deleteProductPg,
  deleteTerritoryPg,
  downloadPrivateDocumentBytesPg,
  getAdminOverviewPg,
  getApplicationDocumentsPg,
  getPublicBootstrapPg,
  getSupabaseAdminClient,
  getSupabaseConfigStatus,
  logNotificationPg,
  lookupTrackingRecordPg,
  OpportunityCategorySchema,
  resolveActiveAdminRolePg,
  seedDefaultCatalogPg,
  submitEnquiryPg,
  submitPartnerApplicationPg,
  updateApplicationWorkflowPg,
  updateEnquiryStatusPg,
  uploadAdminApplicationDocumentPg,
  upsertAdminUserPg,
  upsertInvestmentSettingPg,
  upsertProductPg,
  upsertTerritoryPg,
  upsertWebsiteSettingsPg,
  verifyApplicationDocumentPg,
} from './server/supabaseService.ts';
import { getSitemapEntries } from './src/data/seoConfig.ts';

const OTP_TTL_MS = 5 * 60 * 1000;
const MAX_OTP_ENTRIES = 5000;
const INDIAN_MOBILE_REGEX = /^(?:91)?[6-9][0-9]{9}$/;

interface OtpEntry {
  code: string;
  expiresAt: number;
}

// Note: In-memory OTP storage is single-instance only. Moving OTP challenges to a persistent
// Supabase table or Redis store for multi-instance serverless consistency requires schema approval.
const otpStore = new Map<string, OtpEntry>();

function pruneOtpStore(): void {
  const now = Date.now();
  for (const [k, v] of otpStore.entries()) {
    if (now > v.expiresAt) {
      otpStore.delete(k);
    }
  }
  while (otpStore.size >= MAX_OTP_ENTRIES) {
    const oldestKey = otpStore.keys().next().value;
    if (!oldestKey) break;
    otpStore.delete(oldestKey);
  }
}



const EPHEMERAL_FALLBACK_CHALLENGE_SECRET = crypto.randomBytes(32).toString('hex');

function getChallengeSecret(): string {
  const explicit = (process.env.OTP_CHALLENGE_SECRET || '').trim();
  if (explicit) return explicit;
  const serverKey = (
    process.env.SUPABASE_SECRET_KEY ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    ''
  ).trim();
  if (serverKey) {
    return crypto
      .createHmac('sha256', serverKey)
      .update('independence-fmcg-tracking-proof-v1')
      .digest('hex');
  }
  return EPHEMERAL_FALLBACK_CHALLENGE_SECRET;
}

function computeChallengeToken(cleanRef: string, cleanMobile: string): string {
  return crypto
    .createHmac('sha256', getChallengeSecret())
    .update(`${cleanRef}__${cleanMobile}`)
    .digest('hex')
    .slice(0, 24);
}

function computeVerifiedTrackingProof(cleanRef: string, cleanMobile: string, windowSlot: number): string {
  return crypto
    .createHmac('sha256', getChallengeSecret())
    .update(`verified__${cleanRef}__${cleanMobile}__${windowSlot}`)
    .digest('hex')
    .slice(0, 32);
}

function issueVerifiedTrackingProof(cleanRef: string, cleanMobile: string): string {
  const slot = Math.floor(Date.now() / (10 * 60 * 1000));
  return `${slot}.${computeVerifiedTrackingProof(cleanRef, cleanMobile, slot)}`;
}

function isValidTrackingProof(proof: string | undefined, cleanRef: string, cleanMobile: string): boolean {
  if (!proof || !proof.includes('.')) return false;
  const [slotStr, sig] = proof.split('.');
  const slot = Number(slotStr);
  const currentSlot = Math.floor(Date.now() / (10 * 60 * 1000));
  if (!Number.isInteger(slot) || slot < currentSlot - 1 || slot > currentSlot) return false;
  const expected = computeVerifiedTrackingProof(cleanRef, cleanMobile, slot);
  return constantTimeEqual(sig || '', expected);
}

function constantTimeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

import type { AdminPermission, AdminRole } from './src/types/index.ts';

async function verifySupabaseAdminBearer(authHeader: string | undefined): Promise<{
  ok: boolean;
  email?: string;
  authUserId?: string;
  adminId?: string;
  role?: AdminRole;
  permissions?: AdminPermission[];
  displayName?: string;
  reason?: string;
}> {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return { ok: false, reason: 'Missing Authorization Bearer token.' };
  }
  const accessToken = authHeader.slice(7).trim();
  if (!accessToken || accessToken.length < 20) {
    return { ok: false, reason: 'Invalid Supabase session token.' };
  }
  if (!getSupabaseConfigStatus().configured) {
    return {
      ok: false,
      reason:
        'Supabase server authentication is unavailable. Configure SUPABASE_URL and SUPABASE_SECRET_KEY.',
    };
  }
  try {
    const sb = getSupabaseAdminClient();
    const { data, error } = await sb.auth.getUser(accessToken);
    if (error || !data?.user) {
      return { ok: false, reason: 'Invalid or expired Supabase Auth session.' };
    }
    const user = data.user;
    const email = (user.email || '').trim().toLowerCase();
    const bannedUntil = (user as { banned_until?: string | null }).banned_until;
    const isBanned = Boolean(bannedUntil && new Date(bannedUntil).getTime() > Date.now());
    const isAnonymous = Boolean((user as { is_anonymous?: boolean }).is_anonymous);
    if (!email || !user.email_confirmed_at || isBanned || isAnonymous) {
      return { ok: false, reason: 'Active, email-verified non-anonymous Supabase account is required.' };
    }

    const dbRole = await resolveActiveAdminRolePg(email, user.id);
    if (!dbRole.active || !dbRole.role || !dbRole.adminId) {
      return { ok: false, reason: 'Account is not authorized as an active administrator.' };
    }
    return {
      ok: true,
      email: user.email || email,
      authUserId: user.id,
      adminId: dbRole.adminId,
      role: dbRole.role,
      permissions: dbRole.permissions || [],
      displayName: dbRole.displayName,
    };
  } catch {
    return { ok: false, reason: 'Supabase session verification failed.' };
  }
}

function attachAdminLocals(
  res: Response,
  check: Awaited<ReturnType<typeof verifySupabaseAdminBearer>>
): void {
  res.locals.adminEmail = check.email;
  res.locals.adminRole = check.role;
  res.locals.adminId = check.adminId;
  res.locals.adminPermissions = check.permissions || [];
  res.locals.adminAuthUserId = check.authUserId;
  res.locals.adminDisplayName = check.displayName;
}

function isVerifiedBootstrapSuperAdmin(check: {
  role?: AdminRole;
  adminId?: string;
  email?: string;
}): boolean {
  return (
    check.role === 'super_admin' &&
    check.adminId === 'admin_bootstrap_super' &&
    String(check.email || '').trim().toLowerCase() === 'luckymain143@gmail.com'
  );
}

async function requireAdmin(req: Request, res: Response, next: NextFunction): Promise<void> {
  const check = await verifySupabaseAdminBearer(req.headers.authorization);
  if (!check.ok || !check.email || !check.role || !check.adminId) {
    res.status(403).json({ error: check.reason || 'Administrator authorization required.' });
    return;
  }
  attachAdminLocals(res, check);
  next();
}

async function requireSuperAdmin(req: Request, res: Response, next: NextFunction): Promise<void> {
  const check = await verifySupabaseAdminBearer(req.headers.authorization);
  if (!check.ok || !check.email || !check.role || !check.adminId) {
    res.status(403).json({ error: check.reason || 'Administrator authorization required.' });
    return;
  }
  if (!isVerifiedBootstrapSuperAdmin(check)) {
    res.status(403).json({
      error: 'Restricted: Only Bootstrap Super Admin can perform this administrative operation.',
    });
    return;
  }
  attachAdminLocals(res, check);
  next();
}

function requireAdminPermission(requiredPerms: AdminPermission[]) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const check = await verifySupabaseAdminBearer(req.headers.authorization);
    if (!check.ok || !check.email || !check.role || !check.adminId) {
      res.status(403).json({ error: check.reason || 'Administrator authorization required.' });
      return;
    }
    if (!isVerifiedBootstrapSuperAdmin(check)) {
      const granted = new Set(check.permissions || []);
      const missing = requiredPerms.filter((p) => !granted.has(p));
      if (missing.length > 0) {
        res.status(403).json({
          error: `Permission denied (${check.role}). Super Admin must grant: ${missing.join(', ')}.`,
        });
        return;
      }
    }
    attachAdminLocals(res, check);
    next();
  };
}

function sendDbError(res: Response, err: unknown): Response {
  if (err instanceof ZodError) {
    return res.status(400).json({
      error: `Validation failed: ${err.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ')}`,
    });
  }
  const msg = err instanceof Error ? err.message : 'Database operation failed.';
  if (msg.includes('SUPABASE_NOT_CONFIGURED')) {
    return res.status(503).json({
      code: 'SUPABASE_NOT_READY',
      error:
        'Supabase PostgreSQL is not configured yet. Set SUPABASE_URL and SUPABASE_SECRET_KEY (or SUPABASE_SERVICE_ROLE_KEY) in server environment variables and run migrations.',
    });
  }
  if (msg.includes('DUPLICATE_APPLICATION:')) {
    return res.status(409).json({
      code: 'DUPLICATE_APPLICATION',
      error: msg.replace('DUPLICATE_APPLICATION:', '').trim(),
    });
  }
  if (msg.includes('TERRITORY_RESTRICTED:')) {
    return res.status(409).json({
      code: 'TERRITORY_RESTRICTED',
      error: msg.replace('TERRITORY_RESTRICTED:', '').trim(),
    });
  }
  if (msg.includes('DOCUMENT_NOT_FOUND:') || msg.includes('ENQUIRY_NOT_FOUND:')) {
    return res.status(404).json({
      error: msg.replace(/^(DOCUMENT_NOT_FOUND|ENQUIRY_NOT_FOUND):\s*/, '').trim(),
    });
  }
  if (msg.startsWith('Invalid ') && msg.endsWith(' identifier.')) {
    return res.status(400).json({ error: msg });
  }
  if (msg.includes('relation') || msg.includes('schema cache')) {
    return res.status(503).json({
      code: 'SUPABASE_SCHEMA_MISSING',
      error: `Supabase PostgreSQL schema has not been applied yet: ${msg}`,
    });
  }
  return res.status(500).json({ error: msg });
}

export function isSmtpConfigured(): boolean {
  return Boolean(
    process.env.SMTP_HOST &&
      process.env.SMTP_USER &&
      process.env.SMTP_PASS &&
      process.env.SMTP_FROM
  );
}

export function isWhatsappConfigured(): boolean {
  return Boolean(process.env.WHATSAPP_API_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID);
}

export function isSmsConfigured(): boolean {
  return Boolean(process.env.SMS_PROVIDER_API_KEY && process.env.SMS_SENDER_ID);
}

// Live SMS HTTP dispatch is pending provider-specific integration (e.g., MSG91 / Twilio / DLT gateway).
export function isSmsLiveDispatchAvailable(): boolean {
  return false;
}

async function dispatchNotificationsInternal(params: {
  eventType: string;
  applicationRefId: string;
  email?: string;
  mobile?: string;
  applicantName?: string;
  category?: string;
  remarks?: string;
}): Promise<
  Array<{ channel: 'email' | 'sms' | 'whatsapp'; status: 'sent' | 'not_configured' | 'failed'; detail: string }>
> {
  const cleanRef = params.applicationRefId;
  const cleanEvent = params.eventType;
  const cleanEmail = (params.email || '').trim();
  const cleanMobile = (params.mobile || '').replace(/\D/g, '');
  const safeName = String(params.applicantName || 'Partner').replace(/[\r\n]/g, ' ').slice(0, 100);
  const safeCategory = String(params.category || 'FMCG').replace(/[^a-zA-Z0-9_ -]/g, '').slice(0, 40);
  const safeRemarks = String(params.remarks || '').slice(0, 400);

  const results: Array<{
    channel: 'email' | 'sms' | 'whatsapp';
    status: 'sent' | 'not_configured' | 'failed';
    detail: string;
  }> = [];

  if (cleanEmail && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail) && isSmtpConfigured()) {
    try {
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT) || 587,
        secure: Number(process.env.SMTP_PORT) === 465,
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        },
      });
      await transporter.sendMail({
        from: process.env.SMTP_FROM,
        to: cleanEmail,
        subject: `INDEPENDENCE FMCG – ${cleanEvent} (${cleanRef})`,
        text: `Dear ${safeName},\n\nUpdate for your ${safeCategory} application (${cleanRef}): ${cleanEvent}.\n${safeRemarks ? `Remarks: ${safeRemarks}\n` : ''}\nTrack your application anytime on the INDEPENDENCE FMCG Tracking Portal.\n\nRegards,\nINDEPENDENCE FMCG Partner Onboarding Team`,
      });
      results.push({
        channel: 'email',
        status: 'sent',
        detail: `Email dispatched via SMTP (${process.env.SMTP_HOST})`,
      });
    } catch (err) {
      results.push({
        channel: 'email',
        status: 'failed',
        detail: err instanceof Error ? err.message : 'SMTP delivery error',
      });
    }
  } else {
    results.push({
      channel: 'email',
      status: 'not_configured',
      detail: 'SMTP credentials (SMTP_HOST, SMTP_USER, SMTP_PASS, SMTP_FROM) are not configured.',
    });
  }

  if (cleanMobile.length >= 10 && isWhatsappConfigured()) {
    try {
      const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;
      const waRes = await fetch(`https://graph.facebook.com/v20.0/${phoneId}/messages`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.WHATSAPP_API_TOKEN}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          to: cleanMobile.startsWith('91') ? cleanMobile : `91${cleanMobile}`,
          type: 'text',
          text: {
            body: `INDEPENDENCE FMCG Update: Application ${cleanRef} - ${cleanEvent}.${safeRemarks ? ` Note: ${safeRemarks}` : ''}`,
          },
        }),
      });
      if (waRes.ok) {
        results.push({
          channel: 'whatsapp',
          status: 'sent',
          detail: 'WhatsApp message accepted by Meta Cloud API.',
        });
      } else {
        results.push({
          channel: 'whatsapp',
          status: 'failed',
          detail: `WhatsApp API returned HTTP ${waRes.status}`,
        });
      }
    } catch (err) {
      results.push({
        channel: 'whatsapp',
        status: 'failed',
        detail: err instanceof Error ? err.message : 'WhatsApp delivery error',
      });
    }
  } else {
    results.push({
      channel: 'whatsapp',
      status: 'not_configured',
      detail:
        'WhatsApp Cloud API credentials (WHATSAPP_API_TOKEN, WHATSAPP_PHONE_NUMBER_ID) are not configured.',
    });
  }

  results.push({
    channel: 'sms',
    status: 'not_configured',
    detail: isSmsConfigured()
      ? 'SMS credentials detected, but live SMS provider HTTP integration is pending.'
      : 'SMS gateway integration is pending live provider configuration.',
  });

  // Persist masked notification audit logs into Supabase PostgreSQL when available
  const maskedEmail = cleanEmail ? `${cleanEmail.slice(0, 2)}***@${cleanEmail.split('@')[1] || ''}` : '***';
  const maskedMob = cleanMobile.length >= 4 ? `******${cleanMobile.slice(-4)}` : '******';
  for (const r of results) {
    await logNotificationPg({
      channel: r.channel,
      recipientMasked: r.channel === 'email' ? maskedEmail : maskedMob,
      eventType: cleanEvent,
      applicationRefId: cleanRef,
      status: r.status,
      detail: r.detail,
    });
  }

  return results;
}

export function createApiApp(): express.Express {
  const app = express();
  app.set('trust proxy', 1);

  app.use(
    helmet({
      contentSecurityPolicy:
        process.env.NODE_ENV === 'production'
          ? {
              directives: {
                defaultSrc: ["'self'"],
                scriptSrc: ["'self'"],
                styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
                fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
                imgSrc: ["'self'", 'data:', 'blob:', 'https:'],
                connectSrc: ["'self'", 'https://*.supabase.co', 'wss://*.supabase.co'],
                frameSrc: ["'self'", 'blob:'],
                objectSrc: ["'self'", 'blob:'],
                baseUri: ["'self'"],
                formAction: ["'self'"],
                frameAncestors: ["'self'"],
              },
            }
          : false,
      crossOriginEmbedderPolicy: false,
    })
  );
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=(), usb=()');
    next();
  });
  app.use(express.json({ limit: '10mb' }));

  // Note: Default MemoryStore rate limiting applies per warm server instance; distributed cross-instance
  // enforcement across serverless workers requires a shared Redis or database-backed rate-limit store.
  const generalApiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 180,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many requests, please try again shortly.' },
  });

  const sensitiveLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 25,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Verification or submission rate limit reached. Please retry shortly.' },
  });

  app.use('/api', (_req, res, next) => {
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    next();
  });
  app.use('/api', generalApiLimiter);

  // ---------------------------------------------------------------------------
  // Health & Integration Status
  // ---------------------------------------------------------------------------
  app.get('/api/health', async (_req, res) => {
    const db = await checkSupabaseHealth();
    res.json({
      ok: true,
      service: 'independence-fmcg-api',
      primaryDatabase: 'supabase-postgresql',
      authProvider: 'supabase-auth',
      database: db,
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/db/health', async (_req, res) => {
    const db = await checkSupabaseHealth();
    res.status(db.status === 'READY' ? 200 : 503).json(db);
  });

  app.get('/api/integrations/status', (_req, res) => {
    const emailConfigured = isSmtpConfigured();
    const whatsappConfigured = isWhatsappConfigured();
    const smsCredentialsPresent = isSmsConfigured();
    const smsLiveConfigured = smsCredentialsPresent && isSmsLiveDispatchAvailable();

    res.json({
      email: {
        configured: emailConfigured,
        provider: emailConfigured ? `SMTP (${process.env.SMTP_HOST})` : 'SMTP (No credentials set)',
        status: emailConfigured ? 'READY' : 'NOT CONFIGURED',
      },
      whatsapp: {
        configured: whatsappConfigured,
        provider: whatsappConfigured ? 'Meta WhatsApp Cloud API' : 'WhatsApp Business Cloud API',
        status: whatsappConfigured ? 'READY' : 'NOT CONFIGURED',
      },
      sms: {
        configured: smsLiveConfigured,
        provider: smsCredentialsPresent
          ? 'SMS / OTP Gateway (Credentials set; live provider integration pending)'
          : 'SMS / OTP Gateway (Pending Integration)',
        status: smsLiveConfigured ? 'READY' : 'NOT CONFIGURED',
        pendingIntegration: !smsLiveConfigured,
      },
    });
  });

  // ---------------------------------------------------------------------------
  // Primary Supabase PostgreSQL Public Routes
  // ---------------------------------------------------------------------------
  app.get('/api/db/public/config', (_req, res) => {
    const supabaseUrl = (
      process.env.VITE_SUPABASE_URL ||
      process.env.SUPABASE_URL ||
      'https://acleldqwwqnpnaguwgqk.supabase.co'
    ).trim();
    const candidateKey = (
      process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
      process.env.VITE_SUPABASE_ANON_KEY ||
      process.env.SUPABASE_PUBLISHABLE_KEY ||
      process.env.SUPABASE_ANON_KEY ||
      ''
    ).trim();
    const serverSecret = (
      process.env.SUPABASE_SECRET_KEY ||
      process.env.SUPABASE_SERVICE_ROLE_KEY ||
      ''
    ).trim();

    let safePublishableKey = '';
    if (
      candidateKey &&
      candidateKey !== serverSecret &&
      !candidateKey.startsWith('sb_secret_')
    ) {
      const parts = candidateKey.split('.');
      if (parts.length === 3) {
        try {
          const payloadJson = Buffer.from(parts[1], 'base64url').toString('utf8');
          const payload = JSON.parse(payloadJson) as { role?: string };
          if (!payload.role || payload.role === 'anon') {
            safePublishableKey = candidateKey;
          }
        } catch {
          // Ignore malformed JWT candidate
        }
      } else {
        safePublishableKey = candidateKey;
      }
    }

    res.setHeader('Cache-Control', 'no-store');
    return res.json({
      supabaseUrl,
      supabasePublishableKey: safePublishableKey,
      configured: Boolean(supabaseUrl && safePublishableKey),
    });
  });

  app.get('/api/db/public/bootstrap', async (_req, res) => {
    try {
      const payload = await getPublicBootstrapPg();
      return res.json({ source: 'supabase', ...payload });
    } catch (err) {
      return sendDbError(res, err);
    }
  });

  app.post('/api/db/applications/upload-url', sensitiveLimiter, async (req, res) => {
    try {
      const signed = await createSignedDocumentUploadPg(req.body);
      return res.json(signed);
    } catch (err) {
      return sendDbError(res, err);
    }
  });

  app.post('/api/db/applications/cleanup-pending', sensitiveLimiter, async (req, res) => {
    try {
      const pending = Array.isArray(req.body?.pendingDocuments) ? req.body.pendingDocuments : [];
      const removed = await cleanupVerifiedPendingUploadsPg(pending);
      return res.json({ ok: true, removed });
    } catch (err) {
      return sendDbError(res, err);
    }
  });

  app.post('/api/db/applications', sensitiveLimiter, async (req, res) => {
    try {
      const result = await submitPartnerApplicationPg(req.body);
      await dispatchNotificationsInternal({
        eventType: 'Application Submitted',
        applicationRefId: result.applicationRefId,
        email: req.body?.email,
        mobile: req.body?.mobile,
        applicantName: req.body?.applicantName,
        category: req.body?.category,
      });
      return res.status(201).json({
        applicationRefId: result.applicationRefId,
        applicationId: result.applicationId,
      });
    } catch (err) {
      if (Array.isArray(req.body?.documents)) {
        await cleanupVerifiedPendingUploadsPg(req.body.documents).catch(() => {});
      }
      return sendDbError(res, err);
    }
  });

  app.post('/api/db/tracking/lookup', sensitiveLimiter, async (req, res) => {
    try {
      const { applicationRefId, mobile, verifiedProof } = req.body || {};
      const cleanRef = String(applicationRefId || '').trim().toUpperCase();
      const cleanMob = String(mobile || '').replace(/\D/g, '');
      if (!/^[A-Z0-9-]{6,40}$/.test(cleanRef) || !INDIAN_MOBILE_REGEX.test(cleanMob)) {
        return res.status(400).json({
          error: 'Valid Reference ID and registered 10-digit Indian mobile number are required.',
        });
      }
      if (!isValidTrackingProof(verifiedProof, cleanRef, cleanMob)) {
        return res.status(401).json({ error: 'Mobile ownership verification is required before tracking.' });
      }
      const record = await lookupTrackingRecordPg(cleanRef, cleanMob);
      if (!record) {
        return res.status(404).json({
          error: 'No application matched this Reference ID and Mobile Number combination.',
        });
      }
      return res.json({ record });
    } catch (err) {
      return sendDbError(res, err);
    }
  });

  app.post('/api/db/enquiries', sensitiveLimiter, async (req, res) => {
    try {
      const id = await submitEnquiryPg(req.body);
      return res.status(201).json({ id });
    } catch (err) {
      return sendDbError(res, err);
    }
  });

  // ---------------------------------------------------------------------------
  // Primary Supabase PostgreSQL Admin Routes (Supabase Auth Verified)
  // ---------------------------------------------------------------------------
  app.get('/api/db/admin/verify', requireAdmin, async (_req, res) => {
    return res.json({
      authorized: true,
      isSuperAdmin: isVerifiedBootstrapSuperAdmin({
        role: res.locals.adminRole,
        adminId: res.locals.adminId,
        email: res.locals.adminEmail,
      }),
      email: res.locals.adminEmail,
      role: res.locals.adminRole,
      permissions: res.locals.adminPermissions,
      displayName: res.locals.adminDisplayName,
      authUserId: res.locals.adminAuthUserId,
    });
  });

  app.get('/api/db/admin/overview', requireAdmin, async (_req, res) => {
    try {
      const data = await getAdminOverviewPg(
        res.locals.adminRole as AdminRole,
        res.locals.adminPermissions as AdminPermission[],
        String(res.locals.adminId || '')
      );
      return res.json(data);
    } catch (err) {
      return sendDbError(res, err);
    }
  });

  app.get(
    '/api/db/admin/applications/:id/documents',
    requireAdminPermission(['view_documents']),
    async (req, res) => {
      try {
        const isSuper = isVerifiedBootstrapSuperAdmin({
          role: res.locals.adminRole,
          adminId: res.locals.adminId,
          email: res.locals.adminEmail,
        });
        const docs = await getApplicationDocumentsPg(String(req.params.id || ''), isSuper);
        return res.json({ documents: docs });
      } catch (err) {
        return sendDbError(res, err);
      }
    }
  );

  app.post(
    '/api/db/admin/applications/:id/documents',
    requireAdminPermission(['upload_documents']),
    async (req, res) => {
      try {
        const isSuper = isVerifiedBootstrapSuperAdmin({
          role: res.locals.adminRole,
          adminId: res.locals.adminId,
          email: res.locals.adminEmail,
        });
        const doc = await uploadAdminApplicationDocumentPg({
          applicationId: String(req.params.id || ''),
          docType: req.body?.docType,
          fileName: req.body?.fileName,
          mimeType: req.body?.mimeType,
          fileSize: Number(req.body?.fileSize),
          dataUrl: req.body?.dataUrl,
          actorEmail: res.locals.adminEmail,
          isSuperAdmin: isSuper,
        });
        return res.status(201).json({ document: doc });
      } catch (err) {
        return sendDbError(res, err);
      }
    }
  );

  app.get(
    '/api/db/admin/documents/:docId/download',
    requireSuperAdmin,
    async (req, res) => {
      try {
        const docId = String(req.params.docId || '').trim();
        if (!/^[a-zA-Z0-9_-]{4,80}$/.test(docId)) {
          return res.status(400).json({ error: 'Invalid document identifier.' });
        }
        const { buffer, mimeType, fileName } = await downloadPrivateDocumentBytesPg(docId);
        res.setHeader('Content-Type', mimeType);
        res.setHeader('Cache-Control', 'no-store, private');
        res.setHeader(
          'Content-Disposition',
          `inline; filename="${fileName.replace(/[^a-zA-Z0-9._-]/g, '_')}"`
        );
        return res.send(buffer);
      } catch (err) {
        return sendDbError(res, err);
      }
    }
  );

  const VerifyDocSchema = z.object({
    verified: z.boolean(),
  });

  app.patch(
    '/api/db/admin/applications/:id/documents/:docId',
    requireAdminPermission(['view_documents', 'update_application_workflow']),
    async (req, res) => {
      try {
        const body = VerifyDocSchema.parse(req.body);
        await verifyApplicationDocumentPg(
          String(req.params.id || ''),
          String(req.params.docId || ''),
          body.verified,
          res.locals.adminEmail
        );
        return res.json({ ok: true });
      } catch (err) {
        return sendDbError(res, err);
      }
    }
  );

  const WorkflowUpdateSchema = z.object({
    newStatus: ApplicationStatusSchema,
    publicRemarks: z.string().max(2000).optional().default(''),
    internalRemarks: z.string().max(2000).optional().default(''),
    pendingDocuments: z.array(z.string().trim().min(1).max(200)).max(25).optional().default([]),
  });

  app.patch(
    '/api/db/admin/applications/:id/workflow',
    requireAdminPermission(['update_application_workflow']),
    async (req, res) => {
      try {
        const isSuper = isVerifiedBootstrapSuperAdmin({
          role: res.locals.adminRole,
          adminId: res.locals.adminId,
          email: res.locals.adminEmail,
        });
        const parsed = WorkflowUpdateSchema.parse(req.body);
        const newStatus = parsed.newStatus;
        const { application, notificationContext } = await updateApplicationWorkflowPg({
          applicationId: String(req.params.id || ''),
          newStatus,
          publicRemarks: parsed.publicRemarks,
          internalRemarks: isSuper ? parsed.internalRemarks : '',
          pendingDocuments: parsed.pendingDocuments,
          actorEmail: res.locals.adminEmail,
          isSuperAdmin: isSuper,
        });
        await dispatchNotificationsInternal({
          eventType: `Status Updated: ${newStatus}`,
          applicationRefId: notificationContext.applicationRefId,
          email: notificationContext.email,
          mobile: notificationContext.mobile,
          applicantName: notificationContext.applicantName,
          category: notificationContext.category,
          remarks: notificationContext.publicRemarks,
        });
        return res.json({ application });
      } catch (err) {
        return sendDbError(res, err);
      }
    }
  );

  app.post(
    '/api/db/admin/products',
    requireSuperAdmin,
    async (req, res) => {
      try {
        await upsertProductPg(req.body, res.locals.adminEmail);
        return res.json({ ok: true });
      } catch (err) {
        return sendDbError(res, err);
      }
    }
  );

  app.delete(
    '/api/db/admin/products/:id',
    requireSuperAdmin,
    async (req, res) => {
      try {
        await deleteProductPg(String(req.params.id || ''), res.locals.adminEmail);
        return res.json({ ok: true });
      } catch (err) {
        return sendDbError(res, err);
      }
    }
  );

  app.post(
    '/api/db/admin/territories',
    requireSuperAdmin,
    async (req, res) => {
      try {
        await upsertTerritoryPg(req.body, res.locals.adminEmail);
        return res.json({ ok: true });
      } catch (err) {
        return sendDbError(res, err);
      }
    }
  );

  app.delete(
    '/api/db/admin/territories/:id',
    requireSuperAdmin,
    async (req, res) => {
      try {
        await deleteTerritoryPg(String(req.params.id || ''), res.locals.adminEmail);
        return res.json({ ok: true });
      } catch (err) {
        return sendDbError(res, err);
      }
    }
  );

  app.put(
    '/api/db/admin/investments/:type',
    requireSuperAdmin,
    async (req, res) => {
      try {
        const paramType = OpportunityCategorySchema.parse(req.params.type);
        if (req.body?.opportunityType && req.body.opportunityType !== paramType) {
          return res.status(400).json({
            error: 'Opportunity type in request body does not match route parameter.',
          });
        }
        await upsertInvestmentSettingPg(
          { ...(req.body || {}), opportunityType: paramType },
          res.locals.adminEmail
        );
        return res.json({ ok: true });
      } catch (err) {
        return sendDbError(res, err);
      }
    }
  );

  app.put(
    '/api/db/admin/settings',
    requireSuperAdmin,
    async (req, res) => {
      try {
        await upsertWebsiteSettingsPg(req.body, res.locals.adminEmail);
        return res.json({ ok: true });
      } catch (err) {
        return sendDbError(res, err);
      }
    }
  );

  app.patch(
    '/api/db/admin/enquiries/:id',
    requireAdminPermission(['update_enquiries']),
    async (req, res) => {
      try {
        await updateEnquiryStatusPg(
          String(req.params.id || ''),
          req.body?.status,
          res.locals.adminEmail
        );
        return res.json({ ok: true });
      } catch (err) {
        return sendDbError(res, err);
      }
    }
  );

  app.post(
    '/api/db/admin/admins',
    requireSuperAdmin,
    async (req, res) => {
      try {
        const origin = req.get('origin') || process.env.APP_URL || `${req.protocol}://${req.get('host')}`;
        const result = await upsertAdminUserPg(req.body, res.locals.adminEmail, `${origin}/admin`);
        return res.json({ ok: true, ...result });
      } catch (err) {
        return sendDbError(res, err);
      }
    }
  );

  app.post(
    '/api/db/admin/seed',
    requireSuperAdmin,
    async (_req, res) => {
      try {
        await seedDefaultCatalogPg(res.locals.adminEmail);
        return res.json({ ok: true });
      } catch (err) {
        return sendDbError(res, err);
      }
    }
  );

  // ---------------------------------------------------------------------------
  // Notification Dispatch & OTP Verification Endpoints
  // ---------------------------------------------------------------------------
  app.post(
    '/api/notifications/dispatch',
    sensitiveLimiter,
    requireSuperAdmin,
    async (req, res) => {
      const { eventType, applicationRefId, email, mobile, applicantName, category, remarks } =
        req.body || {};

      const cleanRef = String(applicationRefId || '').trim().toUpperCase();
      const cleanEvent = String(eventType || '').trim();

      if (!cleanEvent || !/^IND-(DLR|CFA|SSK|DST)-[0-9]{4}-[0-9]{6}$/.test(cleanRef)) {
        return res.status(400).json({ error: 'Valid eventType and applicationRefId are required.' });
      }

      const results = await dispatchNotificationsInternal({
        eventType: cleanEvent,
        applicationRefId: cleanRef,
        email,
        mobile,
        applicantName,
        category,
        remarks,
      });
      return res.json({ results });
    }
  );

  app.post('/api/tracking/otp/request', sensitiveLimiter, async (req, res) => {
    const { applicationRefId, mobile } = req.body || {};
    const cleanRef = String(applicationRefId || '').trim().toUpperCase();
    const cleanMobile = String(mobile || '').replace(/\D/g, '');

    if (!/^[A-Z0-9-]{6,40}$/.test(cleanRef) || !INDIAN_MOBILE_REGEX.test(cleanMobile)) {
      return res.status(400).json({
        error: 'Provide a valid Application Reference ID and 10-digit Indian mobile number.',
      });
    }

    if (isSmsConfigured() && isSmsLiveDispatchAvailable()) {
      pruneOtpStore();
      const otpCode = String(crypto.randomInt(100000, 999999));
      const key = `${cleanRef}__${cleanMobile}`;
      otpStore.set(key, { code: otpCode, expiresAt: Date.now() + OTP_TTL_MS });

      return res.json({
        smsConfigured: true,
        mode: 'LIVE_SMS',
        message: 'Verification OTP sent to your registered mobile number.',
      });
    }

    const challengeToken = computeChallengeToken(cleanRef, cleanMobile);
    return res.json({
      smsConfigured: false,
      mode: 'CHALLENGE_VERIFICATION',
      challengeHint:
        'SMS OTP delivery is pending live provider integration. Confirm the last 4 digits of your registered mobile number to match against your Application Reference ID and registered phone.',
      challengeToken,
    });
  });

  app.post('/api/tracking/otp/verify', sensitiveLimiter, (req, res) => {
    const { applicationRefId, mobile, otpCode, last4Confirm, challengeToken } = req.body || {};
    const cleanRef = String(applicationRefId || '').trim().toUpperCase();
    const cleanMobile = String(mobile || '').replace(/\D/g, '');
    const key = `${cleanRef}__${cleanMobile}`;

    if (!/^[A-Z0-9-]{6,40}$/.test(cleanRef) || !INDIAN_MOBILE_REGEX.test(cleanMobile)) {
      return res.status(400).json({
        verified: false,
        error: 'Provide a valid Application Reference ID and 10-digit Indian mobile number.',
      });
    }

    if (isSmsConfigured() && isSmsLiveDispatchAvailable()) {
      const entry = otpStore.get(key);
      if (
        !entry ||
        Date.now() > entry.expiresAt ||
        !constantTimeEqual(entry.code, String(otpCode || '').trim())
      ) {
        return res.status(401).json({ verified: false, error: 'Invalid or expired OTP code.' });
      }
      otpStore.delete(key);
      return res.json({
        verified: true,
        verifiedProof: issueVerifiedTrackingProof(cleanRef, cleanMobile),
      });
    }

    const expectedToken = computeChallengeToken(cleanRef, cleanMobile);
    if (
      constantTimeEqual(String(last4Confirm || '').trim(), cleanMobile.slice(-4)) &&
      constantTimeEqual(String(challengeToken || '').trim(), expectedToken)
    ) {
      return res.json({
        verified: true,
        verifiedProof: issueVerifiedTrackingProof(cleanRef, cleanMobile),
      });
    }
    return res.status(401).json({ verified: false, error: 'Mobile verification failed.' });
  });

  // ---------------------------------------------------------------------------
  // SEO: Dynamic Sitemap.xml and Robots.txt
  // ---------------------------------------------------------------------------
  const OFFICIAL_CANONICAL_ORIGIN = 'https://independencefmcgpartners.in';

  function resolvePublicBaseUrl(): string {
    return OFFICIAL_CANONICAL_ORIGIN;
  }

  app.get('/sitemap.xml', (_req, res) => {
    const baseUrl = resolvePublicBaseUrl();
    const lastmod = new Date().toISOString().split('T')[0];
    const routes = getSitemapEntries();
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${routes
  .map(
    (entry) => `  <url>
    <loc>${baseUrl}${entry.path}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>${entry.changefreq}</changefreq>
    <priority>${entry.priority}</priority>
  </url>`
  )
  .join('\n')}
</urlset>`;
    res.header('Content-Type', 'application/xml; charset=utf-8');
    res.send(xml);
  });

  app.get('/robots.txt', (_req, res) => {
    const baseUrl = resolvePublicBaseUrl();
    res.header('Content-Type', 'text/plain; charset=utf-8');
    res.send(
      `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /track\nDisallow: /api/\n\nSitemap: ${baseUrl}/sitemap.xml\n`
    );
  });

  app.use('/api', (req, res) => {
    res.status(404).json({
      error: `API endpoint not found: ${req.method} ${req.originalUrl}`,
    });
  });

  app.use((err: unknown, req: Request, res: Response, next: NextFunction) => {
    if (!req.path.startsWith('/api')) {
      next(err);
      return;
    }
    const syntaxErr = err as { type?: string; status?: number; message?: string };
    if (syntaxErr?.type === 'entity.parse.failed' || syntaxErr?.status === 400) {
      res.status(400).json({ error: 'Invalid JSON request payload.' });
      return;
    }
    res.status(500).json({
      error: syntaxErr?.message || 'Unexpected internal API error.',
    });
  });

  return app;
}
