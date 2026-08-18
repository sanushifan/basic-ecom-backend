import Product from '../models/Product.js';
import Category from '../models/Category.js';
import { getDescendantIds } from './category.service.js';

export const create = async (data) => {
  const category = await Category.findById(data.category);
  if (!category) throw Object.assign(new Error('Category not found'), { statusCode: 404 });
  return Product.create(data);
};

export const update = async (id, data) => {
  if (data.category) {
    const category = await Category.findById(data.category);
    if (!category) throw Object.assign(new Error('Category not found'), { statusCode: 404 });
  }
  const product = await Product.findByIdAndUpdate(id, data, { new: true, runValidators: true });
  if (!product) throw Object.assign(new Error('Product not found'), { statusCode: 404 });
  return product;
};

export const remove = async (id) => {
  const product = await Product.findByIdAndDelete(id);
  if (!product) throw Object.assign(new Error('Product not found'), { statusCode: 404 });
};

export const getById = async (id) => {
  const product = await Product.findById(id).populate('category', 'name slug');
  if (!product) throw Object.assign(new Error('Product not found'), { statusCode: 404 });
  return product;
};

export const list = async (query) => {
  const { search, category, minPrice, maxPrice, sort, page = 1, limit = 10 } = query;
  const filter = { status: 'active' };

  if (search) {
    filter.$or = [
      { name: { $regex: search, $options: 'i' } },
      { sku: { $regex: search, $options: 'i' } },
    ];
  }

  if (category) {
    const descendantIds = await getDescendantIds(category);
    filter.category = { $in: [category, ...descendantIds] };
  }

  if (minPrice || maxPrice) {
    filter.price = {};
    if (minPrice) filter.price.$gte = Number(minPrice);
    if (maxPrice) filter.price.$lte = Number(maxPrice);
  }

  const sortMap = {
    price_asc: { price: 1 },
    price_desc: { price: -1 },
    newest: { createdAt: -1 },
    oldest: { createdAt: 1 },
  };

  const skip = (Number(page) - 1) * Number(limit);
  const [products, total] = await Promise.all([
    Product.find(filter).populate('category', 'name slug').sort(sortMap[sort] || { createdAt: -1 }).skip(skip).limit(Number(limit)),
    Product.countDocuments(filter),
  ]);

  return { products, total, page: Number(page), pages: Math.ceil(total / Number(limit)) };
};
