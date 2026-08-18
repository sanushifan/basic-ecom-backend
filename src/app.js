import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import { swaggerMiddleware } from './config/swagger.js';
import errorHandler from './middlewares/errorHandler.js';
import authRoutes from './routes/auth.routes.js';
import userRoutes from './routes/user.routes.js';
import categoryRoutes from './routes/category.routes.js';
import productRoutes from './routes/product.routes.js';
import orderRoutes from './routes/order.routes.js';

const app = express();

app.use(helmet());
app.use(express.json());

if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);

// Lazy — build the spec on first request so the full router is available
let _swagger;
app.use('/api/docs', (req, res, next) => {
  if (!_swagger) _swagger = swaggerMiddleware(app);
  const [serve, setup] = _swagger;
  serve(req, res, () => setup(req, res, next));
});

app.use((req, res) => {
  res.status(404).json({ success: false, message: 'Route not found' });
});

app.use(errorHandler);

export default app;
