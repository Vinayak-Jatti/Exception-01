import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../config/env.js', () => ({
  env: {
    NODE_ENV: 'test',
    PORT: 5000,
    MONGODB_URI: 'mongodb://localhost:27017/test',
    CORS_ORIGIN: 'http://localhost:5173',
    CORS_ORIGINS: ['http://localhost:5173'],
    AT_RISK_THRESHOLD_MINUTES: 15,
    INGEST_API_KEY: 'test-ingest-api-key',
    JWT_SECRET: 'test-jwt-secret-at-least-32-characters-long',
    CLIENT_URL: 'http://localhost:5173',
    AUTH_DEMO_MODE: false,
    LOG_LEVEL: 'error',
  },
}));

vi.mock('../auth/auth.model.js', () => ({
  User: {
    findById: vi.fn((id) => ({
      select: () => ({
        lean: async () => ({
          _id: id,
          email: 'ops@dundermifflin.com',
          role: 'OPS_MANAGER',
          emailVerified: true,
          tokenVersion: 0,
        }),
      }),
    })),
  },
  VerificationToken: {},
  AuditLog: { create: vi.fn() },
}));

const emitMock = vi.fn();
vi.mock('../../shared/realtime/socket.js', () => ({
  emitRealtimeEvent: (...args) => emitMock(...args),
  initSocket: vi.fn(),
  closeSocket: vi.fn(),
}));

const shipmentStore = [];
const eventStore = [];

function makeShipmentDoc(raw) {
  return {
    ...raw,
    save: vi.fn(async function save() {
      const idx = shipmentStore.findIndex((s) => String(s._id) === String(this._id));
      if (idx >= 0) {
        shipmentStore[idx] = { ...this };
      }
      return this;
    }),
    toObject() {
      const { save, toObject, ...plain } = this;
      return plain;
    },
  };
}

vi.mock('./shipments.model.js', () => ({
  Shipment: {
    findOne: vi.fn((query) => {
      const match = shipmentStore.find((s) => {
        if (query._id && String(s._id) !== String(query._id)) return false;
        if (query.trackingNumber && s.trackingNumber !== query.trackingNumber) return false;
        if ('deletedAt' in query && s.deletedAt !== query.deletedAt) return false;
        return true;
      });
      const result = match ? makeShipmentDoc(match) : null;
      return {
        select: () => ({
          lean: async () => (result ? result.toObject() : null),
        }),
        then: (resolve) => resolve(result),
      };
    }),
    create: vi.fn(async (doc) => {
      const created = {
        _id: `ship-${shipmentStore.length + 1}`,
        deletedAt: null,
        ...doc,
      };
      shipmentStore.push(created);
      return makeShipmentDoc(created);
    }),
    find: vi.fn(() => ({
      select: () => ({
        sort: () => ({
          skip: () => ({
            limit: () => ({
              lean: async () => shipmentStore,
            }),
          }),
        }),
        lean: async () => [],
      }),
    })),
    countDocuments: vi.fn(async () => shipmentStore.length),
    updateMany: vi.fn(async () => ({ modifiedCount: 0 })),
  },
  ShipmentEvent: {
    findOne: vi.fn((query) => {
      const match = eventStore.find((e) => e.idempotencyKey === query.idempotencyKey) ?? null;
      return {
        lean: async () => match,
      };
    }),
    create: vi.fn(async (doc) => {
      const created = {
        _id: `evt-${eventStore.length + 1}`,
        createdAt: new Date(),
        ...doc,
      };
      eventStore.push(created);
      return {
        ...created,
        toObject: () => ({ ...created }),
      };
    }),
    find: vi.fn(() => ({
      sort: () => ({
        limit: () => ({
          lean: async () => eventStore,
        }),
      }),
    })),
  },
}));

const { createApp } = await import('../../app.js');
const { signSessionJwt, SESSION_COOKIE_NAME } = await import('../auth/index.js');
const app = createApp();
const API_KEY = 'test-ingest-api-key';
const opsCookie = `${SESSION_COOKIE_NAME}=${signSessionJwt({
  userId: '507f1f77bcf86cd799439011',
  role: 'OPS_MANAGER',
  tokenVersion: 0,
})}`;

describe('Shipments feature', () => {
  beforeEach(() => {
    shipmentStore.length = 0;
    eventStore.length = 0;
    emitMock.mockClear();
  });

  it('rejects event ingestion without valid x-api-key (401)', async () => {
    const res = await request(app).post('/api/v1/shipments/events').send({
      trackingNumber: 'DM-1001',
      status: 'IN_TRANSIT',
      location: 'Scranton, PA',
      idempotencyKey: 'key-401',
    });

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  it('creates a shipment via POST /api/v1/shipments (201) and validates input (400)', async () => {
    const badRes = await request(app)
      .post('/api/v1/shipments')
      .set('Cookie', opsCookie)
      .send({
        trackingNumber: 'A',
      });
    expect(badRes.status).toBe(400);

    const okRes = await request(app)
      .post('/api/v1/shipments')
      .set('Cookie', opsCookie)
      .send({
      trackingNumber: 'DM-2001',
      origin: 'Scranton, PA',
      destination: 'New York, NY',
      carrier: 'Dunder Freight',
      product: 'Copy Paper A4',
      quantity: 50,
    });

    expect(okRes.status).toBe(201);
    expect(okRes.body.data.trackingNumber).toBe('DM-2001');
    expect(okRes.body.data.status).toBe('CREATED');
    expect(emitMock).toHaveBeenCalledWith('shipment:created', expect.any(Object));
  });

  it('ingests new event (201), updates status, and returns 200 on duplicate idempotencyKey', async () => {
    const baseTime = new Date('2026-12-17T06:00:00.000Z');
    shipmentStore.push({
      _id: 'ship-1',
      trackingNumber: 'DM-1001',
      origin: 'Scranton, PA',
      destination: 'Boston, MA',
      carrier: 'Dunder Freight',
      status: 'CREATED',
      lastEventAt: baseTime,
      isAtRisk: true,
      deletedAt: null,
    });

    const payload = {
      trackingNumber: 'DM-1001',
      status: 'IN_TRANSIT',
      location: 'Hartford, CT',
      idempotencyKey: 'evt-key-1',
      occurredAt: '2026-12-17T07:00:00.000Z',
    };

    const first = await request(app)
      .post('/api/v1/shipments/events')
      .set('x-api-key', API_KEY)
      .send(payload);

    expect(first.status).toBe(201);
    expect(first.body.meta.duplicate).toBe(false);
    expect(first.body.meta.shipmentStatus).toBe('IN_TRANSIT');
    expect(shipmentStore[0].status).toBe('IN_TRANSIT');
    expect(shipmentStore[0].isAtRisk).toBe(false);
    expect(emitMock).toHaveBeenCalledWith('shipment:event', expect.any(Object));
    expect(emitMock).toHaveBeenCalledWith('shipment:updated', expect.any(Object));

    const duplicate = await request(app)
      .post('/api/v1/shipments/events')
      .set('x-api-key', API_KEY)
      .send(payload);

    expect(duplicate.status).toBe(200);
    expect(duplicate.body.meta.duplicate).toBe(true);
    expect(duplicate.body.data.idempotencyKey).toBe('evt-key-1');
  });

  it('stores out-of-order older events without overwriting newer status or lastEventAt', async () => {
    const newerTime = new Date('2026-12-17T08:00:00.000Z');
    shipmentStore.push({
      _id: 'ship-1',
      trackingNumber: 'DM-1002',
      origin: 'Scranton, PA',
      destination: 'Philadelphia, PA',
      carrier: 'Dunder Freight',
      status: 'IN_TRANSIT',
      lastEventAt: newerTime,
      isAtRisk: false,
      deletedAt: null,
    });

    const olderRes = await request(app)
      .post('/api/v1/shipments/events')
      .set('x-api-key', API_KEY)
      .send({
        trackingNumber: 'DM-1002',
        status: 'PICKED_UP',
        location: 'Scranton Hub',
        idempotencyKey: 'evt-older-1',
        occurredAt: '2026-12-17T06:00:00.000Z',
      });

    expect(olderRes.status).toBe(201);
    expect(olderRes.body.meta.ignoredForState).toBe(true);
    expect(shipmentStore[0].status).toBe('IN_TRANSIT');
    expect(shipmentStore[0].lastEventAt.toISOString()).toBe(newerTime.toISOString());
    expect(eventStore).toHaveLength(1);
    expect(emitMock).toHaveBeenCalledWith('shipment:event', expect.any(Object));
    expect(emitMock).not.toHaveBeenCalledWith('shipment:updated', expect.any(Object));
  });

  it('rejects events for DELIVERED shipments with 409', async () => {
    shipmentStore.push({
      _id: 'ship-1',
      trackingNumber: 'DM-1003',
      origin: 'Scranton, PA',
      destination: 'Newark, NJ',
      carrier: 'Dunder Freight',
      status: 'DELIVERED',
      lastEventAt: new Date('2026-12-17T08:00:00.000Z'),
      isAtRisk: false,
      deletedAt: null,
    });

    const res = await request(app)
      .post('/api/v1/shipments/events')
      .set('x-api-key', API_KEY)
      .send({
        trackingNumber: 'DM-1003',
        status: 'DELAYED',
        location: 'Newark, NJ',
        idempotencyKey: 'evt-delivered-1',
      });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('CONFLICT');
  });
});
