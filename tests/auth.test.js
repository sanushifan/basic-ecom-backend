import 'dotenv/config';
import './setup.js';
import request from 'supertest';
import app from '../src/app.js';

const BASE = '/api/auth';
const user = { name: 'Test User', email: 'test@example.com', password: 'password123' };

describe('Auth', () => {
  describe('POST /register', () => {
    it('registers a new user and returns token', async () => {
      const res = await request(app).post(`${BASE}/register`).send(user);
      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.token).toBeDefined();
      expect(res.body.user.email).toBe(user.email);
      expect(res.body.user.role).toBe('customer');
    });

    it('rejects duplicate email with 409', async () => {
      await request(app).post(`${BASE}/register`).send(user);
      const res = await request(app).post(`${BASE}/register`).send(user);
      expect(res.status).toBe(409);
      expect(res.body.success).toBe(false);
    });

    it('rejects invalid email with 422', async () => {
      const res = await request(app).post(`${BASE}/register`).send({ ...user, email: 'not-an-email' });
      expect(res.status).toBe(422);
    });

    it('rejects short password with 422', async () => {
      const res = await request(app).post(`${BASE}/register`).send({ ...user, password: '123' });
      expect(res.status).toBe(422);
    });

    it('rejects missing name with 422', async () => {
      const res = await request(app).post(`${BASE}/register`).send({ email: user.email, password: user.password });
      expect(res.status).toBe(422);
    });
  });

  describe('POST /login', () => {
    beforeEach(async () => {
      await request(app).post(`${BASE}/register`).send(user);
    });

    it('returns token on valid credentials', async () => {
      const res = await request(app).post(`${BASE}/login`).send({ email: user.email, password: user.password });
      expect(res.status).toBe(200);
      expect(res.body.token).toBeDefined();
      expect(res.body.user.email).toBe(user.email);
    });

    it('rejects wrong password with 401', async () => {
      const res = await request(app).post(`${BASE}/login`).send({ email: user.email, password: 'wrongpass' });
      expect(res.status).toBe(401);
    });

    it('rejects non-existent email with 401', async () => {
      const res = await request(app).post(`${BASE}/login`).send({ email: 'nobody@example.com', password: 'password123' });
      expect(res.status).toBe(401);
    });
  });

  describe('GET /profile', () => {
    let token;

    beforeEach(async () => {
      await request(app).post(`${BASE}/register`).send(user);
      const res = await request(app).post(`${BASE}/login`).send({ email: user.email, password: user.password });
      token = res.body.token;
    });

    it('returns profile for authenticated user', async () => {
      const res = await request(app).get(`${BASE}/profile`).set('Authorization', `Bearer ${token}`);
      expect(res.status).toBe(200);
      expect(res.body.user.email).toBe(user.email);
    });

    it('rejects request with no token with 401', async () => {
      const res = await request(app).get(`${BASE}/profile`);
      expect(res.status).toBe(401);
    });

    it('rejects request with invalid token with 401', async () => {
      const res = await request(app).get(`${BASE}/profile`).set('Authorization', 'Bearer invalidtoken');
      expect(res.status).toBe(401);
    });
  });
});
