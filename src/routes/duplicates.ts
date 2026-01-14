import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import type { AppDeps } from '../deps.js';
import { zodIssues } from '../http/zodIssues.js';

const paramsSchema = z.object({ tenantId: z.uuid() });

export async function registerDuplicateRoutes(app: FastifyInstance, deps: AppDeps) {
  app.get('/tenants/:tenantId/duplicates', async (req, reply) => {
    const parsed = paramsSchema.safeParse(req.params);
    if (!parsed.success) {
      return reply.code(400).send({ error: 'invalid_request', details: zodIssues(parsed.error) });
    }

    if (!deps.tenants.has(parsed.data.tenantId)) {
      return reply.code(404).send({ error: 'tenant_not_found' });
    }

    const items = deps.duplicateWarnings.get(parsed.data.tenantId) ?? [];
    return reply.code(200).send({ items });
  });
}


