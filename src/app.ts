import Fastify, { type FastifyInstance } from 'fastify';
import type { AppDeps } from './deps.js';
import { defaultDeps } from './deps.js';
import { registerDuplicateConsumer } from './events/registerDuplicateConsumer.js';
import { registerOpenApiRoutes } from './openapi.js';
import { registerArticleRoutes } from './routes/articles.js';
import { registerDuplicateRoutes } from './routes/duplicates.js';
import { registerHealthRoutes } from './routes/health.js';
import { registerTenantRoutes } from './routes/tenants.js';

export function buildApp(deps: AppDeps = defaultDeps()): FastifyInstance {
  const app = Fastify({ logger: true });

  registerDuplicateConsumer(deps, app.log);
  registerOpenApiRoutes(app);

  void registerHealthRoutes(app);
  void registerTenantRoutes(app, deps);
  void registerArticleRoutes(app, deps);
  void registerDuplicateRoutes(app, deps);

  return app;
}
