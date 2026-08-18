# E-commerce REST API

A backend-only REST API for an e-commerce application built with Node.js, Express, and MongoDB.

## Tech Stack

| | |
|---|---|
| Runtime | Node.js >= 18 (ESM) |
| Framework | Express.js |
| Database | MongoDB + Mongoose |
| Auth | JWT + bcryptjs |
| Validation | express-validator |
| Security | helmet |
| Logging | morgan |
| Testing | Jest + Supertest |
| Docs | Swagger UI (`/api/docs`) |

## Features

- JWT authentication with Admin / Customer role-based authorization
- Multi-level category management — unlimited nesting, circular-reference prevention
- Product management — search, category filtering, price filtering, sorting, pagination
- Parent category filtering automatically includes all descendant categories
- Order management — atomic stock deduction, status transition validation
- Prices and totals always calculated server-side — never trusted from client
- Embedded order items preserve purchase-time price snapshot
- Centralized error handling with consistent JSON responses
- Integration tests — 51 tests across auth, products, and orders

## Project Structure

```
ecommerce-api/
├── src/
│   ├── config/
│   │   ├── db.js           # MongoDB connection
│   │   └── swagger.js      # OpenAPI spec + Swagger UI
│   ├── controllers/        # Thin route handlers — delegate to services
│   ├── middlewares/
│   │   ├── auth.js         # JWT authenticate + authorize
│   │   ├── validate.js     # express-validator error handler
│   │   ├── errorHandler.js # Centralized error handler
│   │   └── docRoute.js     # Attaches swagger metadata to handlers
│   ├── models/             # Mongoose schemas — User, Category, Product, Order
│   ├── routes/             # Express routers
│   ├── services/           # All business logic
│   ├── validators/         # express-validator rule sets
│   ├── utils/
│   │   └── response.js     # sendSuccess / sendError helpers
│   ├── app.js              # Express app setup
│   └── server.js           # Entry point
├── tests/
│   ├── setup.js
│   ├── auth.test.js
│   ├── product.test.js
│   └── order.test.js
├── seed.js                 # Database seeder
├── .env.example
└── package.json
```

## Setup

### Prerequisites

- Node.js >= 18
- MongoDB running locally or a MongoDB Atlas URI

### Installation

```bash
git clone <repo-url>
cd ecommerce-api
npm install
cp .env.example .env
```

Edit `.env` with your values.

### Environment Variables

```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/ecommerce
JWT_SECRET=your_jwt_secret_key_here
JWT_EXPIRES_IN=7d
NODE_ENV=development
```

### Run

```bash
# Development — auto-reload
npm run dev

# Production
npm start
```

### Seed Database

Populates users, categories, products, and orders with sample data.

```bash
npm run seed
```

Seeded credentials:

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@example.com | admin123 |
| Customer | alice@example.com | alice123 |
| Customer | bob@example.com | bob123 |

### API Documentation

Swagger UI is available at:

```
http://localhost:5000/api/docs
```

---

## API Reference

### Base URL

```
http://localhost:5000/api
```

### Authentication

```
Authorization: Bearer <token>
```

---

### Auth

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| POST | `/auth/register` | Public | Register a new user |
| POST | `/auth/login` | Public | Login and receive JWT |
| GET | `/auth/profile` | Authenticated | Get current user profile |

```json
POST /auth/register
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "password123"
}
```

```json
POST /auth/login
{
  "email": "john@example.com",
  "password": "password123"
}
```

---

### Users

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| GET | `/users` | Admin | List all users |
| PATCH | `/users/:id/status` | Admin | Toggle user active/inactive |

---

### Categories

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| GET | `/categories` | Public | Flat list of all categories |
| GET | `/categories/tree` | Public | Full nested category tree |
| GET | `/categories/:id` | Public | Get single category |
| POST | `/categories` | Admin | Create category |
| PATCH | `/categories/:id` | Admin | Update category |
| DELETE | `/categories/:id` | Admin | Delete category |

```json
POST /categories
{
  "name": "Electronics",
  "slug": "electronics",
  "parent": null
}
```

```json
POST /categories
{
  "name": "Mobiles",
  "slug": "mobiles",
  "parent": "<electronics-id>"
}
```

Category deletion is blocked if the category has child categories or assigned products.

---

### Products

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| GET | `/products` | Public | List products with filters |
| GET | `/products/:id` | Public | Get single product |
| POST | `/products` | Admin | Create product |
| PATCH | `/products/:id` | Admin | Update product |
| DELETE | `/products/:id` | Admin | Delete product |

**Filters**

```
GET /products?search=samsung
GET /products?category=<id>          # includes all descendant categories
GET /products?minPrice=5000&maxPrice=50000
GET /products?sort=price_asc         # price_asc | price_desc | newest | oldest
GET /products?page=1&limit=10
```

Filters can be combined freely.

```json
POST /products
{
  "name": "Samsung Galaxy S24",
  "sku": "SAM-S24-001",
  "description": "Latest Samsung flagship",
  "price": 79999,
  "salePrice": 74999,
  "stock": 100,
  "category": "<category-id>",
  "status": "active"
}
```

---

### Orders

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| POST | `/orders` | Customer | Create an order |
| GET | `/orders/my` | Customer | List own orders |
| GET | `/orders/my/:id` | Customer | Get own order by ID |
| GET | `/orders` | Admin | List all orders |
| GET | `/orders/:id` | Admin | Get any order by ID |
| PATCH | `/orders/:id/status` | Admin | Update order status |

```json
POST /orders
{
  "items": [
    { "productId": "<id>", "quantity": 2 },
    { "productId": "<id>", "quantity": 1 }
  ]
}
```

Only `productId` and `quantity` are accepted. Prices and totals are always calculated server-side.

**Status transitions**

```
Pending → Confirmed | Cancelled
Confirmed → Processing | Cancelled
Processing → Shipped | Cancelled
Shipped → Delivered
Delivered → (terminal)
Cancelled → (terminal)
```

```json
PATCH /orders/:id/status
{
  "status": "Confirmed"
}
```

---

## Error Response Format

```json
{
  "success": false,
  "message": "Descriptive error message"
}
```

---

## Testing

Requires a running MongoDB instance. Tests use a separate database and clean up after themselves.

```bash
npm test
```

Or with an explicit test DB:

```bash
MONGODB_URI=mongodb://localhost:27017/ecommerce_test npm test
```

**Coverage**

- Auth — register, login, profile, validation, duplicate email, invalid token
- Products — CRUD, role checks, search, filters, pagination, parent-category descendant filtering
- Orders — create, stock deduction, access control, full status transition chain, invalid transitions

---

## Key Implementation Decisions

**Embedded order items** — name, SKU, and price are stored inside each order at purchase time. Historical orders stay accurate even if the product is later updated or deleted.

**Atomic stock deduction** — uses `findOneAndUpdate` with `{ stock: { $gte: quantity } }` to prevent overselling. Wrapped in a MongoDB transaction on replica sets; falls back to sequential atomic updates on standalone MongoDB.

**Recursive category tree** — all categories are loaded in a single query and the tree is assembled in memory. No N+1 queries regardless of nesting depth.

**Circular reference prevention** — before reparenting a category, all descendant IDs are collected recursively and checked against the proposed new parent.

**Status transition map** — a plain object enforces valid order status progressions without any state machine library.

**Price trust** — the server always reads price from the database. Any price sent by the client is ignored.
