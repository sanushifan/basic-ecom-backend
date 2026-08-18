import swaggerUi from 'swagger-ui-express';

const BASE_SPEC = {
  openapi: '3.0.0',
  info: {
    title: 'E-commerce REST API',
    version: '1.0.0',
    description: 'Backend E-commerce API with JWT authentication and role-based authorization',
  },
  servers: [{ url: 'http://localhost:5000/api' }],
  components: {
    securitySchemes: {
      bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
    },
    schemas: {
      Error: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: false },
          message: { type: 'string' },
        },
      },
      User: {
        type: 'object',
        properties: {
          _id: { type: 'string' },
          name: { type: 'string' },
          email: { type: 'string' },
          role: { type: 'string', enum: ['customer', 'admin'] },
          isActive: { type: 'boolean' },
          createdAt: { type: 'string', format: 'date-time' },
        },
      },
      Category: {
        type: 'object',
        properties: {
          _id: { type: 'string' },
          name: { type: 'string' },
          slug: { type: 'string' },
          description: { type: 'string' },
          parent: { type: 'string', nullable: true },
          isActive: { type: 'boolean' },
          createdAt: { type: 'string', format: 'date-time' },
        },
      },
      Product: {
        type: 'object',
        properties: {
          _id: { type: 'string' },
          name: { type: 'string' },
          sku: { type: 'string' },
          description: { type: 'string' },
          price: { type: 'number' },
          salePrice: { type: 'number', nullable: true },
          stock: { type: 'integer' },
          category: { type: 'string' },
          status: { type: 'string', enum: ['active', 'inactive', 'out_of_stock'] },
          createdAt: { type: 'string', format: 'date-time' },
        },
      },
      Order: {
        type: 'object',
        properties: {
          _id: { type: 'string' },
          customer: { type: 'string' },
          items: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                product: { type: 'string' },
                name: { type: 'string' },
                sku: { type: 'string' },
                price: { type: 'number' },
                quantity: { type: 'integer' },
                subtotal: { type: 'number' },
              },
            },
          },
          total: { type: 'number' },
          status: { type: 'string', enum: ['Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled'] },
          createdAt: { type: 'string', format: 'date-time' },
        },
      },
    },
  },
  paths: {},
};

const METHODS = ['get', 'post', 'put', 'patch', 'delete'];

// Convert Express :param to OpenAPI {param}
const toOpenApiPath = (path) => path.replace(/:([a-zA-Z_]+)/g, '{$1}');

// Extract path params from an OpenAPI path string
const extractPathParams = (path) =>
  [...path.matchAll(/\{([a-zA-Z_]+)\}/g)].map((m) => ({
    in: 'path',
    name: m[1],
    required: true,
    schema: { type: 'string' },
  }));

// Recursively walk the Express router stack to find all registered routes
const collectRoutes = (stack, prefix = '') => {
  const routes = [];
  for (const layer of stack) {
    if (layer.route) {
      const path = prefix + layer.route.path;
      const methods = Object.keys(layer.route.methods).filter((m) => METHODS.includes(m));
      // Grab _doc metadata from the last handler in the stack (the actual controller)
      const handlers = layer.route.stack.map((l) => l.handle);
      const doc = handlers.map((h) => h._doc).find(Boolean) ?? null;
      routes.push({ path, methods, doc });
    } else if (layer.handle?.stack) {
      const match = layer.regexp.source.match(/^\^\\\/((?:[a-z0-9-]+\\\/)*[a-z0-9-]+)/);
      const segment = match ? '/' + match[1].replace(/\\\//g, '/') : '';
      routes.push(...collectRoutes(layer.handle.stack, prefix + segment));
    }
  }
  return routes;
};

// Build the full OpenAPI spec by reading _doc metadata from each route handler
export const buildSpec = (app) => {
  const spec = { ...BASE_SPEC, paths: {} };
  const routes = collectRoutes(app._router.stack);

  for (const { path, methods, doc } of routes) {
    const openApiPath = toOpenApiPath(path).replace('/api', '');
    if (!spec.paths[openApiPath]) spec.paths[openApiPath] = {};

    const pathParams = extractPathParams(openApiPath);
    const tag = openApiPath.replace('/', '').split('/')[0];
    const tagName = tag.charAt(0).toUpperCase() + tag.slice(1);

    for (const method of methods) {
      spec.paths[openApiPath][method] = {
        tags: [tagName],
        summary: doc?.summary ?? `${method.toUpperCase()} ${openApiPath}`,
        ...(doc?.security && { security: [{ bearerAuth: [] }] }),
        ...(pathParams.length && { parameters: pathParams }),
        ...(doc?.query && {
          parameters: [
            ...pathParams,
            ...doc.query.map((q) => ({ in: 'query', name: q.name, schema: q.schema, description: q.description ?? '' })),
          ],
        }),
        ...(doc?.body && {
          requestBody: {
            required: true,
            content: { 'application/json': { schema: doc.body } },
          },
        }),
        responses: doc?.responses ?? {
          200: { description: 'Success' },
          400: { description: 'Bad request', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
          401: { description: 'Unauthorized', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
          404: { description: 'Not found', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
        },
      };
    }
  }

  return spec;
};

export const swaggerMiddleware = (app) => [swaggerUi.serve, swaggerUi.setup(buildSpec(app))];
