import 'dotenv/config';
import './setup.js';
import request from 'supertest';
import app from '../src/app.js';
import User from '../src/models/User.js';
import Category from '../src/models/Category.js';
import Product from '../src/models/Product.js';

const BASE = '/api/orders';
let customerToken, adminToken, productId, orderId;

beforeEach(async () => {
  await User.create({ name: 'Customer', email: 'customer@example.com', password: 'pass123', role: 'customer' });
  await User.create({ name: 'Admin', email: 'admin@example.com', password: 'pass123', role: 'admin' });

  const [c, a] = await Promise.all([
    request(app).post('/api/auth/login').send({ email: 'customer@example.com', password: 'pass123' }),
    request(app).post('/api/auth/login').send({ email: 'admin@example.com', password: 'pass123' }),
  ]);
  customerToken = c.body.token;
  adminToken = a.body.token;

  const category = await Category.create({ name: 'Gadgets', slug: 'gadgets' });
  const product = await Product.create({
    name: 'Wireless Earbuds',
    sku: 'EARBUDS-001',
    price: 1999,
    stock: 10,
    category: category._id,
    status: 'active',
  });
  productId = product._id.toString();
});

describe('Orders', () => {
  describe('POST /api/orders', () => {
    it('customer can create an order', async () => {
      const res = await request(app).post(BASE)
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ items: [{ productId, quantity: 2 }] });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.order.total).toBe(3998);
      expect(res.body.order.status).toBe('Pending');
      expect(res.body.order.items[0].name).toBe('Wireless Earbuds');
      expect(res.body.order.items[0].price).toBe(1999);
      orderId = res.body.order._id;
    });

    it('deducts stock after order', async () => {
      await request(app).post(BASE)
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ items: [{ productId, quantity: 3 }] });

      const product = await Product.findById(productId);
      expect(product.stock).toBe(7);
    });

    it('rejects order exceeding stock with 400', async () => {
      const res = await request(app).post(BASE)
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ items: [{ productId, quantity: 999 }] });
      expect(res.status).toBe(400);
    });

    it('rejects order for inactive product with 400', async () => {
      await Product.findByIdAndUpdate(productId, { status: 'inactive' });
      const res = await request(app).post(BASE)
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ items: [{ productId, quantity: 1 }] });
      expect(res.status).toBe(400);
    });

    it('rejects order with invalid product ID with 404', async () => {
      const res = await request(app).post(BASE)
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ items: [{ productId: '64f1a2b3c4d5e6f7a8b9c0d1', quantity: 1 }] });
      expect(res.status).toBe(404);
    });

    it('admin cannot place an order — 403', async () => {
      const res = await request(app).post(BASE)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ items: [{ productId, quantity: 1 }] });
      expect(res.status).toBe(403);
    });

    it('unauthenticated request returns 401', async () => {
      const res = await request(app).post(BASE)
        .send({ items: [{ productId, quantity: 1 }] });
      expect(res.status).toBe(401);
    });

    it('rejects empty items array with 422', async () => {
      const res = await request(app).post(BASE)
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ items: [] });
      expect(res.status).toBe(422);
    });
  });

  describe('GET /api/orders/my', () => {
    beforeEach(async () => {
      const res = await request(app).post(BASE)
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ items: [{ productId, quantity: 1 }] });
      orderId = res.body.order._id;
    });

    it('customer can list their own orders', async () => {
      const res = await request(app).get(`${BASE}/my`)
        .set('Authorization', `Bearer ${customerToken}`);
      expect(res.status).toBe(200);
      expect(res.body.orders.length).toBe(1);
    });

    it('customer can get a specific own order', async () => {
      const res = await request(app).get(`${BASE}/my/${orderId}`)
        .set('Authorization', `Bearer ${customerToken}`);
      expect(res.status).toBe(200);
      expect(res.body.order._id).toBe(orderId);
    });

    it('customer cannot access another customer order — 404', async () => {
      // Create a second customer
      await User.create({ name: 'Other', email: 'other@example.com', password: 'pass123', role: 'customer' });
      const otherLogin = await request(app).post('/api/auth/login').send({ email: 'other@example.com', password: 'pass123' });
      const otherToken = otherLogin.body.token;

      const res = await request(app).get(`${BASE}/my/${orderId}`)
        .set('Authorization', `Bearer ${otherToken}`);
      expect(res.status).toBe(404);
    });

    it('admin cannot access customer /my routes — 403', async () => {
      const res = await request(app).get(`${BASE}/my`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(res.status).toBe(403);
    });
  });

  describe('Admin order routes', () => {
    beforeEach(async () => {
      const res = await request(app).post(BASE)
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ items: [{ productId, quantity: 1 }] });
      orderId = res.body.order._id;
    });

    it('admin can list all orders', async () => {
      const res = await request(app).get(BASE)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(res.status).toBe(200);
      expect(res.body.orders.length).toBe(1);
    });

    it('admin can get any order by ID', async () => {
      const res = await request(app).get(`${BASE}/${orderId}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(res.status).toBe(200);
      expect(res.body.order._id).toBe(orderId);
    });

    it('customer cannot access admin order list — 403', async () => {
      const res = await request(app).get(BASE)
        .set('Authorization', `Bearer ${customerToken}`);
      expect(res.status).toBe(403);
    });
  });

  describe('PATCH /api/orders/:id/status', () => {
    beforeEach(async () => {
      const res = await request(app).post(BASE)
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ items: [{ productId, quantity: 1 }] });
      orderId = res.body.order._id;
    });

    it('admin can advance status: Pending → Confirmed', async () => {
      const res = await request(app).patch(`${BASE}/${orderId}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ status: 'Confirmed' });
      expect(res.status).toBe(200);
      expect(res.body.order.status).toBe('Confirmed');
    });

    it('follows full transition chain: Pending → Confirmed → Processing → Shipped → Delivered', async () => {
      const transitions = ['Confirmed', 'Processing', 'Shipped', 'Delivered'];
      for (const status of transitions) {
        const res = await request(app).patch(`${BASE}/${orderId}/status`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ status });
        expect(res.status).toBe(200);
        expect(res.body.order.status).toBe(status);
      }
    });

    it('rejects invalid transition Pending → Shipped with 400', async () => {
      const res = await request(app).patch(`${BASE}/${orderId}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ status: 'Shipped' });
      expect(res.status).toBe(400);
    });

    it('rejects transition from terminal status Delivered with 400', async () => {
      // Advance to Delivered
      for (const s of ['Confirmed', 'Processing', 'Shipped', 'Delivered']) {
        await request(app).patch(`${BASE}/${orderId}/status`)
          .set('Authorization', `Bearer ${adminToken}`).send({ status: s });
      }
      const res = await request(app).patch(`${BASE}/${orderId}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ status: 'Cancelled' });
      expect(res.status).toBe(400);
    });

    it('admin can cancel a Pending order', async () => {
      const res = await request(app).patch(`${BASE}/${orderId}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ status: 'Cancelled' });
      expect(res.status).toBe(200);
      expect(res.body.order.status).toBe('Cancelled');
    });

    it('customer cannot update order status — 403', async () => {
      const res = await request(app).patch(`${BASE}/${orderId}/status`)
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ status: 'Confirmed' });
      expect(res.status).toBe(403);
    });
  });
});
