import type { DuplicateArticleWarningEvent } from '../domain/models.js';

export class InMemoryEventBus {
  private readonly duplicateWarningHandlers: Array<(evt: DuplicateArticleWarningEvent) => void> =
    [];

  subscribeDuplicateWarnings(handler: (evt: DuplicateArticleWarningEvent) => void) {
    this.duplicateWarningHandlers.push(handler);
  }

  publish(evt: DuplicateArticleWarningEvent) {
    for (const h of this.duplicateWarningHandlers) h(evt);
  }
}


