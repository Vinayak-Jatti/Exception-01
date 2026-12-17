import { BadRequestError } from '../errors/AppError.js';
import { sanitizeInput } from '../utils/sanitize.js';

/**
 * Validates and sanitizes req[source] ('body' | 'query' | 'params') with a Zod schema.
 */
export function validate(schema, source = 'body') {
  return (req, res, next) => {
    const sanitized = sanitizeInput(req[source]);
    const parsed = schema.safeParse(sanitized);

    if (!parsed.success) {
      const details = parsed.error.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message,
      }));
      return next(new BadRequestError('Validation failed', details));
    }

    req[source] = parsed.data;
    return next();
  };
}
