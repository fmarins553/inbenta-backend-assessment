export type Tenant = {
  id: string;
  name: string;
  primaryLocale: string;
  createdAt: string;
};

export type KnowledgeArticle = {
  id: string;
  tenantId: string;
  title: string;
  body: string;
  publishedYear: number;
  aliases: string[];
  topics: string[];
  needsReview: boolean;
  createdAt: string;
  updatedAt: string;
};

export type DuplicateArticleWarningEvent = {
  type: 'duplicate_article_warning';
  tenantId: string;
  newArticleId: string;
  matchedArticleId: string;
  matchedOn: 'title' | 'alias';
  matchedValue: string;
  emittedAt: string;
};

export type DuplicateWarningRecord = DuplicateArticleWarningEvent & { id: string };


