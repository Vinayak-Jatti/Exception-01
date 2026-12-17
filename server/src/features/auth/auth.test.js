import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../config/env.js', () => ({
  env: {
    NODE_ENV: 'test',
    PORT: 5000,
    MONGODB_URI: 'mongodb://localhost:27017/test',
    CORS_ORIGIN: 'http://localhost:5173',
    CORS_ORIGINS: ['http://localhost:5173'],
    CLIENT_URL: 'http://localhost:5173',
    AT_RISK_THRESHOLD_MINUTES: 15,
    INGEST_API_KEY: 'test-ingest-api-key',
    JWT_SECRET: 'test-jwt-secret-key-at-least-32-characters',
    MAIL_FROM: 'no-reply@dundermifflin.local',
    AUTH_DEMO_MODE: false,
    LOG_LEVEL: 'error',
  },
}));

const sentOtpEmails = [];
const sentResetEmails = [];

vi.mock('../../shared/mail/mail.service.js', () => ({
  sendOtpEmail: vi.fn(async (payload) => {
    sentOtpEmails.push(payload);
    return { messageId: 'otp-msg' };
  }),
  sendResetEmail: vi.fn(async (payload) => {
    sentResetEmails.push(payload);
    return { messageId: 'reset-msg' };
  }),
}));

vi.mock('../../shared/realtime/socket.js', () => ({
  emitRealtimeEvent: vi.fn(),
  initSocket: vi.fn(),
  closeSocket: vi.fn(),
}));

const users = [];
const tokens = [];
const audits = [];
let idSeq = 1;

function nextObjectId() {
  return String(idSeq++).padStart(24, '0');
}

function wrapUserDoc(raw, includePassword = false) {
  if (!raw) return null;
  const doc = {
    ...raw,
    async save() {
      const idx = users.findIndex((u) => String(u._id) === String(this._id));
      const { save: _s, toJSON: _j, toObject: _o, ...plain } = this;
      if (!includePassword && idx >= 0 && !plain.passwordHash) {
        plain.passwordHash = users[idx].passwordHash;
      }
      if (idx >= 0) users[idx] = plain;
      else users.push(plain);
      return this;
    },
    toJSON() {
      const { passwordHash: _pw, save: _s, toJSON: _j, toObject: _o, ...rest } = this;
      return rest;
    },
    toObject() {
      const { passwordHash: _pw, save: _s, toJSON: _j, toObject: _o, ...rest } = this;
      return rest;
    },
  };
  if (!includePassword) delete doc.passwordHash;
  return doc;
}

function wrapTokenDoc(raw) {
  if (!raw) return null;
  return {
    ...raw,
    async save() {
      const idx = tokens.findIndex((t) => String(t._id) === String(this._id));
      const { save: _s, ...plain } = this;
      if (idx >= 0) tokens[idx] = plain;
      return this;
    },
  };
}

vi.mock('./auth.model.js', () => {
  function UserCtor(fields) {
    return wrapUserDoc(
      {
        _id: nextObjectId(),
        role: 'VIEWER',
        emailVerified: false,
        isDemoUser: false,
        failedAttempts: 0,
        lockUntil: null,
        tokenVersion: 0,
        ...fields,
      },
      true
    );
  }
  UserCtor.findOne = vi.fn((query) => {
    const found = users.find((u) => u.email === query.email) || null;
    return {
      select: (proj) => Promise.resolve(wrapUserDoc(found, proj.includes('+passwordHash'))),
      then: (resolve) => resolve(wrapUserDoc(found, false)),
    };
  });
  UserCtor.findById = vi.fn((id) => {
    const found = users.find((u) => String(u._id) === String(id)) || null;
    return {
      select: () => ({
        lean: async () => {
          if (!found) return null;
          const { passwordHash: _pw, ...rest } = found;
          return rest;
        },
      }),
      then: (resolve) => resolve(wrapUserDoc(found, false)),
    };
  });

  return {
    User: UserCtor,
    VerificationToken: {
      updateMany: vi.fn(async (filter, update) => {
        for (const t of tokens) {
          if (
            String(t.userId) === String(filter.userId) &&
            t.purpose === filter.purpose &&
            t.consumedAt === null
          ) {
            Object.assign(t, update.$set);
          }
        }
      }),
      create: vi.fn(async (doc) => {
        const created = { _id: nextObjectId(), createdAt: new Date(), ...doc };
        tokens.push(created);
        return wrapTokenDoc(created);
      }),
      findOne: vi.fn((filter) => ({
        sort: async () => {
          const matching = tokens
            .filter(
              (t) =>
                String(t.userId) === String(filter.userId) &&
                t.purpose === filter.purpose &&
                t.consumedAt === filter.consumedAt
            )
            .sort((a, b) => b.createdAt - a.createdAt);
          return wrapTokenDoc(matching[0] || null);
        },
      })),
    },
    AuditLog: {
      create: vi.fn(async (entry) => {
        audits.push(entry);
        return entry;
      }),
    },
  };
});

vi.mock('../shipments/shipments.model.js', () => ({
  Shipment: {
    findOne: vi.fn(() => ({ select: () => ({ lean: async () => null }) })),
    create: vi.fn(async (d) => ({ _id: nextObjectId(), ...d, toObject: () => d })),
    find: vi.fn(() => ({
      select: () => ({ sort: () => ({ skip: () => ({ limit: () => ({ lean: async () => [] }) }) }) }),
    })),
    countDocuments: vi.fn(async () => 0),
    aggregate: vi.fn(async () => []),
  },
  ShipmentEvent: { create: vi.fn(async (d) => ({ ...d, toObject: () => d })) },
}));

vi.mock('../inventory/inventory.model.js', () => ({
  Product: {},
  InventoryItem: {
    find: vi.fn(() => ({
      populate: () => ({
        lean: async () => [],
      }),
    })),
  },
}));

const { createApp } = await import('../../app.js');
const app = createApp();

function extractCookie(res) {
  const header = res.headers['set-cookie'];
  return Array.isArray(header) ? header[0].split(';')[0] : null;
}

describe('Auth & RBAC feature', () => {
  beforeEach(() => {
    users.length = 0;
    tokens.length = 0;
    audits.length = 0;
    sentOtpEmails.length = 0;
    sentResetEmails.length = 0;
  });

  it('signs up, stores hashed OTP (never plaintext), verifies email, logs in with OTP, and sets httpOnly cookie', async () => {
    const signupRes = await request(app).post('/api/v1/auth/signup').send({
      email: 'pam@dundermifflin.com',
      password: 'SecurePassword123!',
    });
    expect(signupRes.status).toBe(201);
    expect(sentOtpEmails).toHaveLength(1);

    const rawVerifyCode = sentOtpEmails[0].code;
    expect(tokens[0].tokenHash).not.toBe(rawVerifyCode);
    expect(tokens[0].tokenHash).toMatch(/^[a-f0-9]{64}$/);
    expect(users[0].passwordHash).toContain('$argon2id$');

    const verifyRes = await request(app).post('/api/v1/auth/verify-email').send({
      email: 'pam@dundermifflin.com',
      code: rawVerifyCode,
    });
    expect(verifyRes.status).toBe(200);
    expect(users[0].emailVerified).toBe(true);

    const loginRes = await request(app).post('/api/v1/auth/login').send({
      email: 'pam@dundermifflin.com',
      password: 'SecurePassword123!',
    });
    expect(loginRes.status).toBe(200);
    expect(loginRes.body.data.otpRequired).toBe(true);

    const loginOtp = sentOtpEmails[1].code;
    const otpRes = await request(app).post('/api/v1/auth/login/verify-otp').send({
      email: 'pam@dundermifflin.com',
      code: loginOtp,
    });
    expect(otpRes.status).toBe(200);
    expect(otpRes.body.data.user.passwordHash).toBeUndefined();
    expect(otpRes.headers['set-cookie'][0]).toContain('HttpOnly');

    const cookie = extractCookie(otpRes);
    const meRes = await request(app).get('/api/v1/auth/me').set('Cookie', cookie);
    expect(meRes.status).toBe(200);
    expect(meRes.body.data.user.email).toBe('pam@dundermifflin.com');
    expect(meRes.body.data.user.passwordHash).toBeUndefined();
  });

  it('increments OTP attempts on wrong code and rejects expired OTPs', async () => {
    await request(app).post('/api/v1/auth/signup').send({
      email: 'jim@dundermifflin.com',
      password: 'SecurePassword123!',
    });

    const wrongRes = await request(app).post('/api/v1/auth/verify-email').send({
      email: 'jim@dundermifflin.com',
      code: '000000',
    });
    expect(wrongRes.status).toBe(401);
    expect(tokens[0].attempts).toBe(1);

    // Expire token and retry with the real code
    tokens[0].expiresAt = new Date(Date.now() - 1000);
    const expiredRes = await request(app).post('/api/v1/auth/verify-email').send({
      email: 'jim@dundermifflin.com',
      code: sentOtpEmails[0].code,
    });
    expect(expiredRes.status).toBe(401);
  });

  it('locks account for 15 minutes after 5 failed password attempts and uses generic messages for unknown emails', async () => {
    await request(app).post('/api/v1/auth/signup').send({
      email: 'dwight@dundermifflin.com',
      password: 'BeetFarmsPassword1!',
    });
    await request(app).post('/api/v1/auth/verify-email').send({
      email: 'dwight@dundermifflin.com',
      code: sentOtpEmails[0].code,
    });

    const unknownRes = await request(app).post('/api/v1/auth/login').send({
      email: 'nobody@dundermifflin.com',
      password: 'WrongPassword123!',
    });
    expect(unknownRes.status).toBe(401);

    for (let i = 0; i < 5; i += 1) {
      const failRes = await request(app).post('/api/v1/auth/login').send({
        email: 'dwight@dundermifflin.com',
        password: 'WrongPassword123!',
      });
      expect(failRes.status).toBe(401);
      expect(failRes.body.error.message).toBe(unknownRes.body.error.message);
    }

    expect(users[0].lockUntil).toBeInstanceOf(Date);
    expect(users[0].lockUntil.getTime()).toBeGreaterThan(Date.now() + 14 * 60 * 1000);
    expect(audits.some((a) => a.action === 'ACCOUNT_LOCKED')).toBe(true);

    // Even the RIGHT password must fail while locked
    const whileLocked = await request(app).post('/api/v1/auth/login').send({
      email: 'dwight@dundermifflin.com',
      password: 'BeetFarmsPassword1!',
    });
    expect(whileLocked.status).toBe(401);

    // Forgot-password returns identical generic response for unknown vs known email
    const forgotUnknown = await request(app)
      .post('/api/v1/auth/forgot-password')
      .send({ email: 'ghost@dundermifflin.com' });
    const forgotKnown = await request(app)
      .post('/api/v1/auth/forgot-password')
      .send({ email: 'dwight@dundermifflin.com' });
    expect(forgotUnknown.status).toBe(200);
    expect(forgotUnknown.body.data.message).toBe(forgotKnown.body.data.message);
  });

  it('returns 401 without cookie and blocks VIEWER from write/control routes with 403 while ADMIN can update roles', async () => {
    const unauthRes = await request(app).get('/api/v1/shipments');
    expect(unauthRes.status).toBe(401);

    await request(app).post('/api/v1/auth/signup').send({
      email: 'viewer@dundermifflin.com',
      password: 'ViewerPassword123!',
    });
    await request(app).post('/api/v1/auth/verify-email').send({
      email: 'viewer@dundermifflin.com',
      code: sentOtpEmails[0].code,
    });
    await request(app).post('/api/v1/auth/login').send({
      email: 'viewer@dundermifflin.com',
      password: 'ViewerPassword123!',
    });
    const viewerLogin = await request(app).post('/api/v1/auth/login/verify-otp').send({
      email: 'viewer@dundermifflin.com',
      code: sentOtpEmails[1].code,
    });
    const viewerCookie = extractCookie(viewerLogin);

    const readOk = await request(app).get('/api/v1/shipments').set('Cookie', viewerCookie);
    expect(readOk.status).toBe(200);

    const invUnauth = await request(app).get('/api/v1/inventory');
    expect(invUnauth.status).toBe(401);

    const invOk = await request(app).get('/api/v1/inventory').set('Cookie', viewerCookie);
    expect(invOk.status).toBe(200);

    const writeBlocked = await request(app)
      .post('/api/v1/shipments')
      .set('Cookie', viewerCookie)
      .send({
        trackingNumber: 'DM-9999',
        origin: 'Bengaluru',
        destination: 'Mysuru',
        carrier: 'Kaveri',
      });
    expect(writeBlocked.status).toBe(403);

    const simControlBlocked = await request(app)
      .post('/api/v1/simulation/start')
      .set('Cookie', viewerCookie)
      .send({});
    expect(simControlBlocked.status).toBe(403);

    // Promote a second user to ADMIN and verify PATCH /api/v1/users/:id/role
    await request(app).post('/api/v1/auth/signup').send({
      email: 'michael@dundermifflin.com',
      password: 'AdminPassword123!',
    });
    users[1].role = 'ADMIN';
    users[1].emailVerified = true;
    await request(app).post('/api/v1/auth/login').send({
      email: 'michael@dundermifflin.com',
      password: 'AdminPassword123!',
    });
    const adminLogin = await request(app).post('/api/v1/auth/login/verify-otp').send({
      email: 'michael@dundermifflin.com',
      code: sentOtpEmails[3].code,
    });
    const adminCookie = extractCookie(adminLogin);

    const roleUpdate = await request(app)
      .patch(`/api/v1/users/${users[0]._id}/role`)
      .set('Cookie', adminCookie)
      .send({ role: 'OPS_MANAGER' });
    expect(roleUpdate.status).toBe(200);
    expect(roleUpdate.body.data.user.role).toBe('OPS_MANAGER');
  });

  it('stores reset token hashed and invalidates old JWT session via tokenVersion increment on password reset', async () => {
    await request(app).post('/api/v1/auth/signup').send({
      email: 'angela@dundermifflin.com',
      password: 'OldPassword123!',
    });
    await request(app).post('/api/v1/auth/verify-email').send({
      email: 'angela@dundermifflin.com',
      code: sentOtpEmails[0].code,
    });
    await request(app).post('/api/v1/auth/login').send({
      email: 'angela@dundermifflin.com',
      password: 'OldPassword123!',
    });
    const loginOtpRes = await request(app).post('/api/v1/auth/login/verify-otp').send({
      email: 'angela@dundermifflin.com',
      code: sentOtpEmails[1].code,
    });
    const oldSessionCookie = extractCookie(loginOtpRes);

    await request(app)
      .post('/api/v1/auth/forgot-password')
      .send({ email: 'angela@dundermifflin.com' });
    expect(sentResetEmails).toHaveLength(1);

    const resetUrl = new URL(sentResetEmails[0].resetUrl);
    const rawResetToken = resetUrl.searchParams.get('token');
    const storedResetDoc = tokens.find((t) => t.purpose === 'PASSWORD_RESET');
    expect(storedResetDoc.tokenHash).not.toBe(rawResetToken);
    expect(storedResetDoc.tokenHash).toMatch(/^[a-f0-9]{64}$/);

    const resetRes = await request(app).post('/api/v1/auth/reset-password').send({
      email: 'angela@dundermifflin.com',
      token: rawResetToken,
      newPassword: 'BrandNewPassword456!',
    });
    expect(resetRes.status).toBe(200);
    expect(users[0].tokenVersion).toBe(1);

    // Old session cookie must now be rejected with 401!
    const oldSessionCheck = await request(app)
      .get('/api/v1/auth/me')
      .set('Cookie', oldSessionCookie);
    expect(oldSessionCheck.status).toBe(401);
  });
});
