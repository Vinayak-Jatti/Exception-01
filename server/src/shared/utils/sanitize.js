/**
 * Recursively strips MongoDB operator keys (starting with '$' or containing '.')
 * from plain objects/arrays to prevent operator injection.
 */
export function sanitizeInput(value) {
  if (Array.isArray(value)) {
    return value.map((item) => sanitizeInput(item));
  }

  if (value !== null && typeof value === 'object' && !(value instanceof Date)) {
    const cleaned = {};
    for (const [key, entryValue] of Object.entries(value)) {
      if (key.startsWith('$') || key.includes('.')) {
        continue;
      }
      cleaned[key] = sanitizeInput(entryValue);
    }
    return cleaned;
  }

  return value;
}
