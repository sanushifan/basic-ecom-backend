import 'dotenv/config';
import mongoose from 'mongoose';
import User from './src/models/User.js';
import Category from './src/models/Category.js';
import Product from './src/models/Product.js';
import Order from './src/models/Order.js';

await mongoose.connect(process.env.MONGODB_URI);
console.log('Connected to MongoDB');

// Clear existing data
await Promise.all([
  User.deleteMany({}),
  Category.deleteMany({}),
  Product.deleteMany({}),
  Order.deleteMany({}),
]);
console.log('Cleared existing data');

// ─── Users ────────────────────────────────────────────────────────────────────
const [admin, customer1, customer2] = await User.create([
  { name: 'Admin',       email: 'admin@example.com',    password: 'admin123',    role: 'admin' },
  { name: 'Alice Smith', email: 'alice@example.com',    password: 'alice123',    role: 'customer' },
  { name: 'Bob Jones',   email: 'bob@example.com',      password: 'bob123',      role: 'customer' },
]);
console.log('Users seeded');

// ─── Categories ───────────────────────────────────────────────────────────────
const electronics = await Category.create({ name: 'Electronics', slug: 'electronics', description: 'Electronic devices and accessories' });
const mobiles      = await Category.create({ name: 'Mobiles',    slug: 'mobiles',     description: 'Smartphones and accessories', parent: electronics._id });
const android      = await Category.create({ name: 'Android',    slug: 'android',     description: 'Android smartphones',         parent: mobiles._id });
const iphones      = await Category.create({ name: 'iPhones',    slug: 'iphones',     description: 'Apple iPhones',               parent: mobiles._id });
const computers    = await Category.create({ name: 'Computers',  slug: 'computers',   description: 'Laptops and desktops',        parent: electronics._id });
const laptops      = await Category.create({ name: 'Laptops',    slug: 'laptops',     description: 'Portable computers',          parent: computers._id });
const fashion      = await Category.create({ name: 'Fashion',    slug: 'fashion',     description: 'Clothing and accessories' });
const mens         = await Category.create({ name: "Men's",      slug: 'mens',        description: "Men's clothing",              parent: fashion._id });
const womens       = await Category.create({ name: "Women's",    slug: 'womens',      description: "Women's clothing",            parent: fashion._id });
console.log('Categories seeded');

// ─── Products ─────────────────────────────────────────────────────────────────
const products = await Product.create([
  {
    name: 'Samsung Galaxy S24',
    sku: 'SAM-S24-001',
    description: 'Latest Samsung flagship with 200MP camera',
    price: 79999,
    salePrice: 74999,
    stock: 50,
    category: android._id,
    status: 'active',
  },
  {
    name: 'OnePlus 12',
    sku: 'OP-12-001',
    description: 'Flagship killer with Snapdragon 8 Gen 3',
    price: 64999,
    stock: 30,
    category: android._id,
    status: 'active',
  },
  {
    name: 'iPhone 15 Pro',
    sku: 'APL-IP15P-001',
    description: 'Apple iPhone 15 Pro with titanium design',
    price: 134900,
    salePrice: 129900,
    stock: 25,
    category: iphones._id,
    status: 'active',
  },
  {
    name: 'iPhone 15',
    sku: 'APL-IP15-001',
    description: 'Apple iPhone 15 with Dynamic Island',
    price: 79900,
    stock: 40,
    category: iphones._id,
    status: 'active',
  },
  {
    name: 'MacBook Air M3',
    sku: 'APL-MBA-M3-001',
    description: 'Apple MacBook Air with M3 chip, 8GB RAM, 256GB SSD',
    price: 114900,
    salePrice: 109900,
    stock: 20,
    category: laptops._id,
    status: 'active',
  },
  {
    name: 'Dell XPS 15',
    sku: 'DEL-XPS15-001',
    description: 'Dell XPS 15 with Intel Core i7, 16GB RAM, 512GB SSD',
    price: 149999,
    stock: 15,
    category: laptops._id,
    status: 'active',
  },
  {
    name: 'Classic White T-Shirt',
    sku: 'FSH-MTS-001',
    description: '100% cotton classic fit t-shirt',
    price: 599,
    stock: 200,
    category: mens._id,
    status: 'active',
  },
  {
    name: 'Floral Summer Dress',
    sku: 'FSH-WFD-001',
    description: 'Light floral print summer dress',
    price: 1299,
    salePrice: 999,
    stock: 80,
    category: womens._id,
    status: 'active',
  },
  {
    name: 'Wireless Earbuds Pro',
    sku: 'ELEC-WEP-001',
    description: 'Active noise cancellation, 30hr battery',
    price: 4999,
    salePrice: 3999,
    stock: 60,
    category: electronics._id,
    status: 'active',
  },
  {
    name: 'Budget Android Phone',
    sku: 'AND-BUD-001',
    description: 'Entry-level Android smartphone',
    price: 8999,
    stock: 0,
    category: android._id,
    status: 'out_of_stock',
  },
]);
console.log('Products seeded');

// ─── Orders ───────────────────────────────────────────────────────────────────
const p1 = products[0]; // Samsung Galaxy S24
const p2 = products[2]; // iPhone 15 Pro
const p3 = products[6]; // Classic White T-Shirt
const p4 = products[8]; // Wireless Earbuds Pro

await Order.create([
  {
    customer: customer1._id,
    items: [
      { product: p1._id, name: p1.name, sku: p1.sku, price: p1.salePrice, quantity: 1, subtotal: p1.salePrice },
      { product: p3._id, name: p3.name, sku: p3.sku, price: p3.price,     quantity: 2, subtotal: p3.price * 2 },
    ],
    total: p1.salePrice + p3.price * 2,
    status: 'Delivered',
    statusHistory: [
      { status: 'Pending' },
      { status: 'Confirmed' },
      { status: 'Processing' },
      { status: 'Shipped' },
      { status: 'Delivered' },
    ],
  },
  {
    customer: customer1._id,
    items: [
      { product: p4._id, name: p4.name, sku: p4.sku, price: p4.salePrice, quantity: 1, subtotal: p4.salePrice },
    ],
    total: p4.salePrice,
    status: 'Processing',
    statusHistory: [
      { status: 'Pending' },
      { status: 'Confirmed' },
      { status: 'Processing' },
    ],
  },
  {
    customer: customer2._id,
    items: [
      { product: p2._id, name: p2.name, sku: p2.sku, price: p2.salePrice, quantity: 1, subtotal: p2.salePrice },
    ],
    total: p2.salePrice,
    status: 'Pending',
    statusHistory: [{ status: 'Pending' }],
  },
]);
console.log('Orders seeded');

await mongoose.connection.close();

console.log('\n✓ Seed complete\n');
console.log('  Admin    →  admin@example.com   /  admin123');
console.log('  Customer →  alice@example.com   /  alice123');
console.log('  Customer →  bob@example.com     /  bob123');
