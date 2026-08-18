import { body } from 'express-validator';

export const productValidator = [
  body('name').trim().notEmpty().withMessage('Product name is required'),
  body('sku').trim().notEmpty().withMessage('SKU is required'),
  body('price').isFloat({ min: 0 }).withMessage('Price must be a non-negative number'),
  body('salePrice')
    .optional({ nullable: true })
    .isFloat({ min: 0 })
    .withMessage('Sale price must be a non-negative number'),
  body('stock').isInt({ min: 0 }).withMessage('Stock must be a non-negative integer'),
  body('category').isMongoId().withMessage('Valid category ID is required'),
  body('status')
    .optional()
    .isIn(['active', 'inactive', 'out_of_stock'])
    .withMessage('Invalid status value'),
];
