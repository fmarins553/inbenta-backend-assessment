import type { FastifyInstance } from 'fastify';

export function registerOpenApiRoutes(app: FastifyInstance) {
  const spec = {
    openapi: '3.0.3',
    info: {
      title: 'Inbenta Backend Assessment API',
      version: '1.0.0',
    },
    paths: {
      '/health': {
        get: {
          responses: {
            '200': { description: 'OK' },
          },
        },
      },
      '/tenants': {
        post: {
          requestBody: { required: true },
          responses: {
            '201': { description: 'Created' },
            '400': { description: 'Invalid request' },
          },
        },
      },
      '/articles': {
        get: {
          parameters: [
            { name: 'tenantId', in: 'query' },
            { name: 'publishedYear', in: 'query' },
            { name: 'title', in: 'query' },
            { name: 'limit', in: 'query' },
            { name: 'offset', in: 'query' },
            { name: 'sortBy', in: 'query' },
            { name: 'sortDir', in: 'query' },
          ],
          responses: {
            '200': { description: 'OK' },
            '400': { description: 'Invalid request' },
          },
        },
        post: {
          requestBody: { required: true },
          responses: {
            '201': { description: 'Created' },
            '400': { description: 'Invalid request' },
            '404': { description: 'Tenant not found' },
          },
        },
      },
      '/articles/{articleId}': {
        put: {
          parameters: [{ name: 'articleId', in: 'path', required: true }],
          requestBody: { required: true },
          responses: {
            '200': { description: 'OK' },
            '400': { description: 'Invalid request' },
            '404': { description: 'Article not found' },
          },
        },
      },
      '/tenants/{tenantId}/duplicates': {
        get: {
          parameters: [{ name: 'tenantId', in: 'path', required: true }],
          responses: {
            '200': { description: 'OK' },
            '400': { description: 'Invalid request' },
            '404': { description: 'Tenant not found' },
          },
        },
      },
      '/openapi.json': {
        get: { responses: { '200': { description: 'OK' } } },
      },
      '/docs': {
        get: { responses: { '200': { description: 'OK' } } },
      },
    },
  } as const;

  app.get('/openapi.json', async (_req, reply) => reply.code(200).send(spec));

  // Minimal docs page (uses Swagger UI via CDN).
  app.get('/docs', async (_req, reply) => {
    const html = `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>API Docs</title>
    <link rel="stylesheet" href="https://unpkg.com/swagger-ui-dist@5/swagger-ui.css" />
  </head>
  <body>
    <div id="swagger-ui"></div>
    <script src="https://unpkg.com/swagger-ui-dist@5/swagger-ui-bundle.js"></script>
    <script>
      window.ui = SwaggerUIBundle({ url: '/openapi.json', dom_id: '#swagger-ui' });
    </script>
  </body>
</html>`;
    return reply.type('text/html; charset=utf-8').send(html);
  });
}
