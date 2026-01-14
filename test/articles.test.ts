import { describe, expect, it } from 'vitest';
import { buildApp } from '../src/app.js';

describe('knowledge API', () => {
  it('creates a tenant, creates an article, lists with filters, and updates atomically', async () => {
    const app = buildApp();
    const cleanup = async () => app.close();

    try {
      const tRes = await app.inject({
        method: 'POST',
        url: '/tenants',
        payload: { name: 'Acme Inc.', primaryLocale: 'en-US' }
      });
      expect(tRes.statusCode).toBe(201);
      const tenant = tRes.json() as { id: string };

      const aRes = await app.inject({
        method: 'POST',
        url: '/articles',
        payload: {
          tenantId: tenant.id,
          title: 'How to reset your password',
          body: 'Steps...',
          publishedYear: 2024,
          aliases: ['Password reset guide', 'Forgot password'],
          topics: ['Authentication']
        }
      });
      expect(aRes.statusCode).toBe(201);
      const article = aRes.json() as { id: string };

      const listByYear = await app.inject({
        method: 'GET',
        url: `/articles?tenantId=${tenant.id}&publishedYear=2024&limit=10&offset=0&sortBy=createdAt&sortDir=desc`
      });
      expect(listByYear.statusCode).toBe(200);
      const listByYearBody = listByYear.json() as {
        items: Array<{ id: string }>;
        total: number;
        limit: number;
        offset: number;
      };
      expect(listByYearBody.total).toBe(1);
      expect(listByYearBody.items).toHaveLength(1);

      const listByAlias = await app.inject({
        method: 'GET',
        url: `/articles?tenantId=${tenant.id}&title=forgot&limit=10&offset=0`
      });
      expect(listByAlias.statusCode).toBe(200);
      expect((listByAlias.json() as { items: Array<{ id: string }> }).items[0]?.id).toBe(
        article.id
      );

      const upd = await app.inject({
        method: 'PUT',
        url: `/articles/${article.id}`,
        payload: {
          title: 'Reset password (updated)',
          body: 'New steps...',
          publishedYear: 2025,
          aliases: ['Forgot password'],
          topics: ['Authentication', 'Onboarding']
        }
      });
      expect(upd.statusCode).toBe(200);
      const updated = upd.json() as { publishedYear: number; aliases: string[]; topics: string[] };
      expect(updated.publishedYear).toBe(2025);
      expect(updated.aliases).toEqual(['Forgot password']);
      expect(updated.topics).toEqual(['Authentication', 'Onboarding']);
    } finally {
      await cleanup();
    }
  });

  it('emits and consumes duplicate_article_warning and marks new article as needsReview', async () => {
    const app = buildApp();
    const cleanup = async () => app.close();

    try {
      const tRes = await app.inject({
        method: 'POST',
        url: '/tenants',
        payload: { name: 'Beta LLC', primaryLocale: 'en-US' }
      });
      const tenant = tRes.json() as { id: string };

      const first = await app.inject({
        method: 'POST',
        url: '/articles',
        payload: {
          tenantId: tenant.id,
          title: 'Account creation',
          body: '...',
          publishedYear: 2020,
          aliases: ['Sign up'],
          topics: []
        }
      });
      expect(first.statusCode).toBe(201);

      const second = await app.inject({
        method: 'POST',
        url: '/articles',
        payload: {
          tenantId: tenant.id,
          title: 'Sign up',
          body: 'Duplicate-ish',
          publishedYear: 2021,
          aliases: [],
          topics: []
        }
      });
      expect(second.statusCode).toBe(201);
      const secondArticle = second.json() as { id: string; needsReview: boolean };
      expect(secondArticle.needsReview).toBe(true);

      const dup = await app.inject({
        method: 'GET',
        url: `/tenants/${tenant.id}/duplicates`
      });
      expect(dup.statusCode).toBe(200);
      const body = dup.json() as { items: Array<{ newArticleId: string; matchedOn: string }> };
      expect(body.items.length).toBeGreaterThan(0);
      expect(body.items.some((x) => x.newArticleId === secondArticle.id)).toBe(true);
    } finally {
      await cleanup();
    }
  });
});


