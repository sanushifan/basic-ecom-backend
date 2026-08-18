import mongoose from 'mongoose';
import Order from '../models/Order.js';
import Product from '../models/Product.js';

const TRANSITIONS = {
  Pending: ['Confirmed', 'Cancelled'],
  Confirmed: ['Processing', 'Cancelled'],
  Processing: ['Shipped', 'Cancelled'],
  Shipped: ['Delivered'],
  Delivered: [],
  Cancelled: [],
};

export const createOrder = async (customerId, items) => {
  const products = await Product.find({ _id: { $in: items.map((i) => i.productId) } });

  if (products.length !== items.length)
    throw Object.assign(new Error('One or more products not found'), { statusCode: 404 });

  const productMap = Object.fromEntries(products.map((p) => [p._id.toString(), p]));

  for (const item of items) {
    const product = productMap[item.productId];
    if (product.status !== 'active')
      throw Object.assign(new Error(`Product "${product.name}" is not available`), { statusCode: 400 });
    if (product.stock < item.quantity)
      throw Object.assign(new Error(`Insufficient stock for "${product.name}"`), { statusCode: 400 });
  }

  // Always use DB price — never trust client-submitted prices
  const orderItems = items.map((item) => {
    const product = productMap[item.productId];
    const price = product.salePrice ?? product.price;
    return { product: product._id, name: product.name, sku: product.sku, price, quantity: item.quantity, subtotal: price * item.quantity };
  });

  const total = orderItems.reduce((sum, i) => sum + i.subtotal, 0);

  // Try transaction (replica set). Fall back to sequential atomic updates on standalone MongoDB.
  try {
    const session = await mongoose.startSession();
    session.startTransaction();
    try {
      for (const item of items) {
        const result = await Product.findOneAndUpdate(
          { _id: item.productId, stock: { $gte: item.quantity } },
          { $inc: { stock: -item.quantity } },
          { session }
        );
        if (!result)
          throw Object.assign(new Error(`Insufficient stock for product ID ${item.productId}`), { statusCode: 400 });
      }
      const [order] = await Order.create(
        [{ customer: customerId, items: orderItems, total, statusHistory: [{ status: 'Pending' }] }],
        { session }
      );
      await session.commitTransaction();
      session.endSession();
      return order;
    } catch (err) {
      await session.abortTransaction();
      session.endSession();
      throw err;
    }
  } catch (err) {
    if (err.statusCode) throw err;
    for (const item of items) {
      const result = await Product.findOneAndUpdate(
        { _id: item.productId, stock: { $gte: item.quantity } },
        { $inc: { stock: -item.quantity } }
      );
      if (!result)
        throw Object.assign(new Error(`Insufficient stock for product ID ${item.productId}`), { statusCode: 400 });
    }
    return Order.create({ customer: customerId, items: orderItems, total, statusHistory: [{ status: 'Pending' }] });
  }
};

export const getCustomerOrders = (customerId) =>
  Order.find({ customer: customerId }).sort({ createdAt: -1 });

export const getCustomerOrder = async (customerId, orderId) => {
  const order = await Order.findOne({ _id: orderId, customer: customerId });
  if (!order) throw Object.assign(new Error('Order not found'), { statusCode: 404 });
  return order;
};

export const getAllOrders = (query) => {
  const filter = {};
  if (query.status) filter.status = query.status;
  return Order.find(filter).populate('customer', 'name email').sort({ createdAt: -1 });
};

export const getOrderById = async (orderId) => {
  const order = await Order.findById(orderId).populate('customer', 'name email');
  if (!order) throw Object.assign(new Error('Order not found'), { statusCode: 404 });
  return order;
};

export const updateStatus = async (orderId, newStatus) => {
  const order = await Order.findById(orderId);
  if (!order) throw Object.assign(new Error('Order not found'), { statusCode: 404 });

  if (!TRANSITIONS[order.status].includes(newStatus))
    throw Object.assign(new Error(`Cannot transition from "${order.status}" to "${newStatus}"`), { statusCode: 400 });

  order.status = newStatus;
  order.statusHistory.push({ status: newStatus });
  return order.save();
};
