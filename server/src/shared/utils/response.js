export function sendSuccess(res, data, statusCode = 200, meta = {}) {
  return res.status(statusCode).json({
    data,
    error: null,
    meta: {
      requestId: res.locals.requestId ?? null,
      ...meta,
    },
  });
}
