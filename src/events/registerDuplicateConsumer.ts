import { randomUUID } from 'node:crypto';
import type { FastifyBaseLogger } from 'fastify';
import type { AppDeps } from '../deps.js';
import type { DuplicateWarningRecord } from '../domain/models.js';

export function registerDuplicateConsumer(deps: AppDeps, log: FastifyBaseLogger) {
  deps.eventBus.subscribeDuplicateWarnings((evt) => {
    const record: DuplicateWarningRecord = { id: randomUUID(), ...evt };

    const list = deps.duplicateWarnings.get(evt.tenantId) ?? [];
    list.push(record);
    deps.duplicateWarnings.set(evt.tenantId, list);

    const article = deps.articles.get(evt.newArticleId);
    if (article) {
      article.needsReview = true;
      article.updatedAt = new Date().toISOString();
    }

    log.warn({ evt }, 'duplicate_article_warning: possible duplicate knowledge article detected');
  });
}


