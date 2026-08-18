# E-commerce REST API

A backend-only E-commerce REST API built with Node.js, Express, and MongoDB.

## Tech Stack

- **Node.js** + **Express.js** — HTTP server and routing
- **MongoDB** + **Mongoose** — Database and ODM
- **JWT** — Stateless authentication
- **bcryptjs** — Password hashing
- **express-validator** — Request validation
- **helmet** — Basic HTTP security headers
- **morgan** — Request logging

## Features

- JWT-based authentication with role-based authorization (Admin / Customer)
- Multi-level category management with unlimited nesting and circular-reference prevention
- Product management with search, filtering, sorting, and pagination
- Order management with atomic stock deduction and status transition validation
- Centralized error handling with consistent response format
- Integration tests with Jest + Supertest

## Project Structure

```
src/
├── config/         # Database connection
├── controllers/    # Route handlers (thin layer, delegates to services)
├── middlewares/    # Auth, validation, error handling
├── models/         # Mongoose schemas
├── routes/         # Express routers
├── services/       # Business logic
├── validators/     # express-validator rule sets
├── utils/          # Response helpers
├── app.js          # Express app setup
└── server.js       # Entry point
tests/              # Integration tests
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
# Edit .env with your values
```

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
# Development (with auto-reload)
npm run dev

# Production
npm start
```

## API Documentation

### Base URL

```
http://localhost:5000/api
```

### Authentication

Include the JWT token in the `Authorization` header:

```
Authorization: Bearer <token>
```

---

### Auth

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| POST | `/api/auth/register` | Public | Register a new user |
| POST | `/api/auth/login` | Public | Login and receive JWT |
| GET | `/api/auth/profile` | Authenticated | Get current user profile |

**Register**
```json
POST /api/auth/register
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "password123"
}
```

**Login**
```json
POST /api/auth/login
{
  "email": "john@example.com",
  "password": "password123"
}
```

---

### Users (Admin only)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/users` | List all users |
| PATCH | `/api/users/:id/status` | Toggle user active/inactive |

---

### Categories

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| GET | `/api/categories` | Public | List all categories |
| GET | `/api/categories/tree` | Public | Get full nested category tree |
| GET | `/api/categories/:id` | Public | Get single category |
| POST | `/api/categories` | Admin | Create category |
| PATCH | `/api/categories/:id` | Admin | Update category |
| DELETE | `/api/categories/:id` | Admin | Delete category |

**Create Category**
```json
POST /api/categories
{
  "name": "Electronics",
  "slug": "electronics",
  "description": "Electronic products",
  "parent": null
}
```

**Create Sub-category**
```json
POST /api/categories
{
  "name": "Mobiles",
  "slug": "mobiles",
  "parent": "<electronics-category-id>"
}
```

---

### Products

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| GET | `/api/products` | Public | List products with filters |
| GET | `/api/products/:id` | Public | Get single product |
| POST | `/api/products` | Admin | Create product |
| PATCH | `/api/products/:id` | Admin | Update product |
| DELETE | `/api/products/:id` | Admin | Delete product |

**Product Listing Filters**

```
GET /api/products?search=phone
GET /api/products?category=<categoryId>
GET /api/products?minPrice=10000&maxPrice=50000
GET /api/products?sort=price_asc        # price_asc | price_desc | newest | oldest
GET /api/products?page=1&limit=10
```

All filters can be combined:
```
GET /api/products?search=phone&category=<id>&minPrice=5000&sort=price_asc&page=1&limit=10
```

> Filtering by a parent category automatically includes all descendant categories.

**Create Product**
```json
POST /api/products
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
| POST | `/api/orders` | Customer | Create an order |
| GET | `/api/orders/my` | Customer | List own orders |
| GET | `/api/orders/my/:id` | Customer | Get own order by ID |
| GET | `/api/orders` | Admin | List all orders |
| GET | `/api/orders/:id` | Admin | Get any order by ID |
| PATCH | `/api/orders/:id/status` | Admin | Update order status |

**Create Order**
```json
POST /api/orders
{
  "items": [
    { "productId": "<product-id>", "quantity": 2 },
    { "productId": "<product-id-2>", "quantity": 1 }
  ]
}
```

> Prices and totals are always calculated on the backend. Never send prices from the client.

**Update Order Status**
```json
PATCH /api/orders/:id/status
{
  "status": "Confirmed"
}
```

Valid status transitions:
```
Pending → Confirmed | Cancelled
Confirmed → Processing | Cancelled
Processing → Shipped | Cancelled
Shipped → Delivered
Delivered → (terminal)
Cancelled → (terminal)
```

---

## Error Response Format

All errors follow this consistent format:

```json
{
  "success": false,
  "message": "Descriptive error message"
}
```

## Testing

Tests require a running MongoDB instance (uses a separate test database).

```bash
# Set test DB in .env or export before running
MONGODB_URI=mongodb://localhost:27017/ecommerce_test npm test
```

Tests cover:
- Auth registration, login, profile
- Product CRUD and filtering
- Order creation, stock deduction, status transitions

## Key Implementation Decisions

- **Embedded order items**: Product name, SKU, and price are stored inside each order so historical orders remain accurate even if the product is later updated or deleted.
- **Atomic stock deduction**: Uses MongoDB `findOneAndUpdate` with a `$gte` stock condition inside a transaction to prevent overselling under concurrent requests.
- **Recursive category tree**: All categories are loaded in a single query and the tree is built in memory — avoids N+1 queries.
- **Circular reference prevention**: Before reparenting a category, all descendant IDs are collected and checked against the proposed new parent.
- **Status transitions**: A simple transition map enforces valid order status progressions without complex state machine libraries.
- **Price trust**: The server always uses the product price from the database. Client-submitted prices are ignored entirely.
