import type { FastifyInstance } from 'fastify';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import type { AppDeps } from '../deps.js';
import type { Tenant } from '../domain/models.js';
import { zodIssues } from '../http/zodIssues.js';

const createTenantSchema = z.object({
  name: z.string().min(1),
  primaryLocale: z.string().min(2),
});

export async function registerTenantRoutes(app: FastifyInstance, deps: AppDeps) {
  app.post('/tenants', async (req, reply) => {
    const parsed = createTenantSchema.safeParse(req.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: 'invalid_request', details: zodIssues(parsed.error) });
    }

    const now = new Date().toISOString();
    const tenant: Tenant = {
      id: randomUUID(),
      name: parsed.data.name,
      primaryLocale: parsed.data.primaryLocale,
      createdAt: now,
    };
    deps.tenants.set(tenant.id, tenant);
    return reply.code(201).send(tenant);
  });
}
