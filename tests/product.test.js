import 'dotenv/config';
import './setup.js';
import request from 'supertest';
import app from '../src/app.js';
import User from '../src/models/User.js';
import Category from '../src/models/Category.js';

const BASE = '/api/products';
let adminToken, customerToken, categoryId, productId;

beforeEach(async () => {
  // Create admin and customer
  await User.create({ name: 'Admin', email: 'admin@example.com', password: 'admin123', role: 'admin' });
  await User.create({ name: 'Customer', email: 'customer@example.com', password: 'customer123', role: 'customer' });

  const [adminRes, customerRes] = await Promise.all([
    request(app).post('/api/auth/login').send({ email: 'admin@example.com', password: 'admin123' }),
    request(app).post('/api/auth/login').send({ email: 'customer@example.com', password: 'customer123' }),
  ]);

  adminToken = adminRes.body.token;
  customerToken = customerRes.body.token;

  const cat = await Category.create({ name: 'Electronics', slug: 'electronics' });
  categoryId = cat._id.toString();
});

describe('Products', () => {
  describe('POST /api/products', () => {
    it('admin can create a product', async () => {
      const res = await request(app)
        .post(BASE)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Test Phone', sku: 'PHONE-001', price: 29999, stock: 50, category: categoryId });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.product.sku).toBe('PHONE-001');
      productId = res.body.product._id;
    });

    it('rejects duplicate SKU with 409', async () => {
      await request(app).post(BASE).set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Phone A', sku: 'DUPE-001', price: 999, stock: 10, category: categoryId });
      const res = await request(app).post(BASE).set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Phone B', sku: 'DUPE-001', price: 999, stock: 10, category: categoryId });
      expect(res.status).toBe(409);
    });

    it('rejects invalid category ID with 404', async () => {
      const res = await request(app).post(BASE).set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Phone', sku: 'SKU-X', price: 999, stock: 10, category: '64f1a2b3c4d5e6f7a8b9c0d1' });
      expect(res.status).toBe(404);
    });

    it('rejects missing required fields with 422', async () => {
      const res = await request(app).post(BASE).set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Incomplete' });
      expect(res.status).toBe(422);
    });

    it('customer cannot create a product — 403', async () => {
      const res = await request(app).post(BASE).set('Authorization', `Bearer ${customerToken}`)
        .send({ name: 'Phone', sku: 'SKU-Y', price: 999, stock: 10, category: categoryId });
      expect(res.status).toBe(403);
    });

    it('unauthenticated request returns 401', async () => {
      const res = await request(app).post(BASE)
        .send({ name: 'Phone', sku: 'SKU-Z', price: 999, stock: 10, category: categoryId });
      expect(res.status).toBe(401);
    });
  });

  describe('GET /api/products', () => {
    beforeEach(async () => {
      const res = await request(app).post(BASE).set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Samsung Galaxy', sku: 'SAM-001', price: 29999, stock: 50, category: categoryId });
      productId = res.body.product._id;

      await request(app).post(BASE).set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'iPhone 15', sku: 'IPH-001', price: 89999, stock: 20, category: categoryId });
    });

    it('lists active products publicly', async () => {
      const res = await request(app).get(BASE);
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.products)).toBe(true);
      expect(res.body.total).toBe(2);
    });

    it('supports search by name', async () => {
      const res = await request(app).get(`${BASE}?search=samsung`);
      expect(res.status).toBe(200);
      expect(res.body.products.length).toBe(1);
      expect(res.body.products[0].name).toBe('Samsung Galaxy');
    });

    it('supports category filter', async () => {
      const res = await request(app).get(`${BASE}?category=${categoryId}`);
      expect(res.status).toBe(200);
      expect(res.body.products.length).toBe(2);
    });

    it('supports price range filter', async () => {
      const res = await request(app).get(`${BASE}?minPrice=50000&maxPrice=100000`);
      expect(res.status).toBe(200);
      expect(res.body.products.length).toBe(1);
      expect(res.body.products[0].name).toBe('iPhone 15');
    });

    it('supports sort by price ascending', async () => {
      const res = await request(app).get(`${BASE}?sort=price_asc`);
      expect(res.status).toBe(200);
      expect(res.body.products[0].price).toBeLessThan(res.body.products[1].price);
    });

    it('supports pagination', async () => {
      const res = await request(app).get(`${BASE}?page=1&limit=1`);
      expect(res.status).toBe(200);
      expect(res.body.products.length).toBe(1);
      expect(res.body.pages).toBe(2);
    });

    it('filters by parent category includes descendant products', async () => {
      const child = await Category.create({ name: 'Mobiles', slug: 'mobiles', parent: categoryId });
      await request(app).post(BASE).set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Budget Phone', sku: 'BUD-001', price: 9999, stock: 30, category: child._id.toString() });

      const res = await request(app).get(`${BASE}?category=${categoryId}`);
      expect(res.status).toBe(200);
      // Should include products from Electronics AND Mobiles
      expect(res.body.products.length).toBe(3);
    });
  });

  describe('GET /api/products/:id', () => {
    beforeEach(async () => {
      const res = await request(app).post(BASE).set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Test Product', sku: 'TEST-001', price: 999, stock: 10, category: categoryId });
      productId = res.body.product._id;
    });

    it('returns a single product', async () => {
      const res = await request(app).get(`${BASE}/${productId}`);
      expect(res.status).toBe(200);
      expect(res.body.product._id).toBe(productId);
    });

    it('returns 404 for non-existent product', async () => {
      const res = await request(app).get(`${BASE}/64f1a2b3c4d5e6f7a8b9c0d1`);
      expect(res.status).toBe(404);
    });
  });

  describe('PATCH /api/products/:id', () => {
    beforeEach(async () => {
      const res = await request(app).post(BASE).set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Update Me', sku: 'UPD-001', price: 5000, stock: 10, category: categoryId });
      productId = res.body.product._id;
    });

    it('admin can update price and stock', async () => {
      const res = await request(app).patch(`${BASE}/${productId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ price: 4500, stock: 20 });
      expect(res.status).toBe(200);
      expect(res.body.product.price).toBe(4500);
      expect(res.body.product.stock).toBe(20);
    });

    it('customer cannot update a product — 403', async () => {
      const res = await request(app).patch(`${BASE}/${productId}`)
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ price: 100 });
      expect(res.status).toBe(403);
    });
  });

  describe('DELETE /api/products/:id', () => {
    beforeEach(async () => {
      const res = await request(app).post(BASE).set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Delete Me', sku: 'DEL-001', price: 999, stock: 5, category: categoryId });
      productId = res.body.product._id;
    });

    it('admin can delete a product', async () => {
      const res = await request(app).delete(`${BASE}/${productId}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(res.status).toBe(200);

      const check = await request(app).get(`${BASE}/${productId}`);
      expect(check.status).toBe(404);
    });

    it('customer cannot delete a product — 403', async () => {
      const res = await request(app).delete(`${BASE}/${productId}`)
        .set('Authorization', `Bearer ${customerToken}`);
      expect(res.status).toBe(403);
    });
  });
});
