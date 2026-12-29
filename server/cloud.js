export const DEFAULT_ALLOWED_ORIGINS = Object.freeze([
  "https://voloda06346.github.io",
  "http://localhost:8080",
  "http://127.0.0.1:8080"
]);

export function isAllowedOrigin(origin, allowedOrigins = new Set(DEFAULT_ALLOWED_ORIGINS)) {
  return typeof origin === "string" && allowedOrigins.has(origin);
}

export function createCorsHeaders(origin, allowedOrigins = new Set(DEFAULT_ALLOWED_ORIGINS)) {
  if (!origin || !isAllowedOrigin(origin, allowedOrigins)) return {};
  return {
    "access-control-allow-origin": origin,
    "access-control-allow-methods": "GET, POST, OPTIONS",
    "access-control-allow-headers": "content-type",
    "vary": "Origin"
  };
}
