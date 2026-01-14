import type { FastifyInstance } from 'fastify';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import type { AppDeps } from '../deps.js';
import type { KnowledgeArticle } from '../domain/models.js';
import { zodIssues } from '../http/zodIssues.js';
import { normalize, uniqNormalized } from '../utils/strings.js';

const createArticleSchema = z.object({
  tenantId: z.uuid(),
  title: z.string().min(1),
  body: z.string().min(1),
  publishedYear: z.number().int().min(0).max(9999),
  aliases: z.array(z.string().min(1)).optional().default([]),
  topics: z.array(z.string().min(1)).optional().default([]),
});

const updateArticleSchema = z.object({
  title: z.string().min(1),
  body: z.string().min(1),
  publishedYear: z.number().int().min(0).max(9999),
  aliases: z.array(z.string().min(1)),
  topics: z.array(z.string().min(1)),
});

const listArticlesQuerySchema = z.object({
  tenantId: z.uuid().optional(),
  publishedYear: z.coerce.number().int().min(0).max(9999).optional(),
  title: z.string().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional().default(50),
  offset: z.coerce.number().int().min(0).optional().default(0),
  sortBy: z
    .enum(['createdAt', 'updatedAt', 'publishedYear', 'title'])
    .optional()
    .default('createdAt'),
  sortDir: z.enum(['asc', 'desc']).optional().default('desc'),
});

const articleIdParamsSchema = z.object({ articleId: z.uuid() });

function compareArticles(
  a: KnowledgeArticle,
  b: KnowledgeArticle,
  sortBy: z.infer<typeof listArticlesQuerySchema>['sortBy'],
  sortDir: z.infer<typeof listArticlesQuerySchema>['sortDir'],
) {
  const dir = sortDir === 'asc' ? 1 : -1;
  let cmp = 0;

  if (sortBy === 'publishedYear') {
    cmp = a.publishedYear - b.publishedYear;
  } else if (sortBy === 'title') {
    cmp = normalize(a.title).localeCompare(normalize(b.title));
  } else if (sortBy === 'createdAt') {
    cmp = a.createdAt.localeCompare(b.createdAt);
  } else if (sortBy === 'updatedAt') {
    cmp = a.updatedAt.localeCompare(b.updatedAt);
  }

  if (cmp === 0) cmp = a.id.localeCompare(b.id);
  return cmp * dir;
}

export async function registerArticleRoutes(app: FastifyInstance, deps: AppDeps) {
  app.post('/articles', async (req, reply) => {
    const parsed = createArticleSchema.safeParse(req.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: 'invalid_request', details: zodIssues(parsed.error) });
    }

    const tenant = deps.tenants.get(parsed.data.tenantId);
    if (!tenant) {
      return reply.code(404).send({ error: 'tenant_not_found' });
    }

    const now = new Date().toISOString();
    const id = randomUUID();
    const article: KnowledgeArticle = {
      id,
      tenantId: parsed.data.tenantId,
      title: parsed.data.title,
      body: parsed.data.body,
      publishedYear: parsed.data.publishedYear,
      aliases: uniqNormalized(parsed.data.aliases),
      topics: uniqNormalized(parsed.data.topics),
      needsReview: false,
      createdAt: now,
      updatedAt: now,
    };

    deps.articles.set(article.id, article);

    const titleNorm = normalize(parsed.data.title);
    for (const existing of deps.articles.values()) {
      if (existing.id === id) continue;
      if (existing.tenantId !== parsed.data.tenantId) continue;

      if (normalize(existing.title) === titleNorm) {
        deps.eventBus.publish({
          type: 'duplicate_article_warning',
          tenantId: parsed.data.tenantId,
          newArticleId: id,
          matchedArticleId: existing.id,
          matchedOn: 'title',
          matchedValue: existing.title,
          emittedAt: now,
        });
        continue;
      }

      for (const a of existing.aliases) {
        if (normalize(a) === titleNorm) {
          deps.eventBus.publish({
            type: 'duplicate_article_warning',
            tenantId: parsed.data.tenantId,
            newArticleId: id,
            matchedArticleId: existing.id,
            matchedOn: 'alias',
            matchedValue: a,
            emittedAt: now,
          });
          break;
        }
      }
    }

    return reply.code(201).send(article);
  });

  app.get('/articles', async (req, reply) => {
    const parsed = listArticlesQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      return reply.code(400).send({ error: 'invalid_request', details: zodIssues(parsed.error) });
    }

    const { tenantId, publishedYear, title, limit, offset, sortBy, sortDir } = parsed.data;
    const titleNeedle = title ? normalize(title) : undefined;

    let items = Array.from(deps.articles.values()).filter((a) => {
      if (tenantId && a.tenantId !== tenantId) return false;
      if (publishedYear != null && a.publishedYear !== publishedYear) return false;
      if (titleNeedle) {
        const inTitle = normalize(a.title).includes(titleNeedle);
        const inAliases = a.aliases.some((al) => normalize(al).includes(titleNeedle));
        if (!inTitle && !inAliases) return false;
      }
      return true;
    });

    items.sort((a, b) => compareArticles(a, b, sortBy, sortDir));

    const total = items.length;
    items = items.slice(offset, offset + limit);

    return reply.code(200).send({ items, total, limit, offset, sortBy, sortDir });
  });

  app.put('/articles/:articleId', async (req, reply) => {
    const paramsParsed = articleIdParamsSchema.safeParse(req.params);
    if (!paramsParsed.success) {
      return reply.code(400).send({ error: 'invalid_request', details: zodIssues(paramsParsed.error) });
    }

    const bodyParsed = updateArticleSchema.safeParse(req.body);
    if (!bodyParsed.success) {
      return reply.code(400).send({ error: 'invalid_request', details: zodIssues(bodyParsed.error) });
    }

    const existing = deps.articles.get(paramsParsed.data.articleId);
    if (!existing) {
      return reply.code(404).send({ error: 'article_not_found' });
    }

    const now = new Date().toISOString();
    const updated: KnowledgeArticle = {
      ...existing,
      title: bodyParsed.data.title,
      body: bodyParsed.data.body,
      publishedYear: bodyParsed.data.publishedYear,
      aliases: uniqNormalized(bodyParsed.data.aliases),
      topics: uniqNormalized(bodyParsed.data.topics),
      updatedAt: now,
    };
    deps.articles.set(updated.id, updated);

    return reply.code(200).send(updated);
  });
}


