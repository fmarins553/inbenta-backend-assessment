import type { z } from 'zod';

export function zodIssues(error: z.ZodError) {
  return error.issues.map((i) => ({
    path: i.path,
    code: i.code,
    message: i.message,
  }));
}


