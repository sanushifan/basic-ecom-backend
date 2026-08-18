import Category from '../models/Category.js';
import Product from '../models/Product.js';

export const create = async (data) => {
  if (data.parent) {
    const parent = await Category.findById(data.parent);
    if (!parent) throw Object.assign(new Error('Parent category not found'), { statusCode: 404 });
  }
  return Category.create(data);
};

export const update = async (id, data) => {
  if (data.parent) {
    if (data.parent.toString() === id)
      throw Object.assign(new Error('A category cannot be its own parent'), { statusCode: 400 });

    const parent = await Category.findById(data.parent);
    if (!parent) throw Object.assign(new Error('Parent category not found'), { statusCode: 404 });

    // Collect all descendants to prevent circular reparenting
    const descendants = await getDescendantIds(id);
    if (descendants.map(String).includes(data.parent.toString()))
      throw Object.assign(new Error('Cannot move a category under one of its descendants'), { statusCode: 400 });
  }

  const category = await Category.findByIdAndUpdate(id, data, { new: true, runValidators: true });
  if (!category) throw Object.assign(new Error('Category not found'), { statusCode: 404 });
  return category;
};

export const remove = async (id) => {
  if (await Category.exists({ parent: id }))
    throw Object.assign(new Error('Cannot delete a category that has child categories'), { statusCode: 400 });
  if (await Product.exists({ category: id }))
    throw Object.assign(new Error('Cannot delete a category that has products assigned to it'), { statusCode: 400 });

  const category = await Category.findByIdAndDelete(id);
  if (!category) throw Object.assign(new Error('Category not found'), { statusCode: 404 });
};

// Recursively collect all descendant IDs — used for circular-ref checks and product filtering
export const getDescendantIds = async (categoryId) => {
  const children = await Category.find({ parent: categoryId }).select('_id');
  if (!children.length) return [];
  const childIds = children.map((c) => c._id);
  const nestedIds = await Promise.all(childIds.map(getDescendantIds));
  return [...childIds, ...nestedIds.flat()];
};

// Build nested tree in memory from a flat list — single query, no N+1
const buildTree = (categories, parentId = null) =>
  categories
    .filter((c) => String(c.parent) === String(parentId))
    .map((c) => ({ ...c, children: buildTree(categories, c._id) }));

export const getTree = async () => {
  const all = await Category.find().lean();
  return buildTree(all);
};
