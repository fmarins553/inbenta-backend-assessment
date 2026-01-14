import type { KnowledgeArticle, DuplicateWarningRecord, Tenant } from './domain/models.js';
import { InMemoryEventBus } from './events/inMemoryEventBus.js';

export type AppDeps = {
  tenants: Map<string, Tenant>;
  articles: Map<string, KnowledgeArticle>;
  duplicateWarnings: Map<string, DuplicateWarningRecord[]>;
  eventBus: InMemoryEventBus;
};

export function defaultDeps(): AppDeps {
  return {
    tenants: new Map(),
    articles: new Map(),
    duplicateWarnings: new Map(),
    eventBus: new InMemoryEventBus(),
  };
}


